// RaptorVR Wi-Fi picker. Return only visible network names, never profiles or keys.
#include <windows.h>
#include <wlanapi.h>
#include <cstdio>
#include <memory>
#include <string>
#include <vector>

namespace {
struct Client {
    HANDLE handle{};
    ~Client() { if (handle) WlanCloseHandle(handle, nullptr); }
};
struct FreeWlan { void operator()(void* p) const { WlanFreeMemory(p); } };
struct Event {
    HANDLE handle = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    ~Event() { if (handle) CloseHandle(handle); }
};
void WINAPI onNotice(WLAN_NOTIFICATION_DATA* n, PVOID context) {
    if (n && n->NotificationSource == WLAN_NOTIFICATION_SOURCE_ACM &&
        (n->NotificationCode == wlan_notification_acm_scan_complete ||
         n->NotificationCode == wlan_notification_acm_scan_fail)) {
        SetEvent(static_cast<HANDLE>(context));
    }
}
int failure(DWORD code) { return code == ERROR_ACCESS_DENIED ? 2 : 3; }
}

int main() {
    // Keep the event alive until after WlanCloseHandle unregisters callbacks.
    Event ready;
    Client client;
    DWORD version = 0;
    DWORD status = WlanOpenHandle(2, nullptr, &version, &client.handle);
    if (status != ERROR_SUCCESS) return failure(status);
    WLAN_INTERFACE_INFO_LIST* raw = nullptr;
    status = WlanEnumInterfaces(client.handle, nullptr, &raw);
    if (status != ERROR_SUCCESS) return failure(status);
    std::unique_ptr<WLAN_INTERFACE_INFO_LIST,FreeWlan> interfaces(raw);
    if (!raw->dwNumberOfItems) return 3;
    const bool notify = ready.handle && WlanRegisterNotification(client.handle,
        WLAN_NOTIFICATION_SOURCE_ACM, TRUE, onNotice, ready.handle, nullptr, nullptr) == ERROR_SUCCESS;
    bool pending = false;
    for (DWORD i = 0; i < raw->dwNumberOfItems; ++i) {
        status = WlanScan(client.handle, &raw->InterfaceInfo[i].InterfaceGuid, nullptr, nullptr, nullptr);
        if (status == ERROR_ACCESS_DENIED) return 2;
        pending |= (status == ERROR_SUCCESS);
    }
    if (notify && pending) WaitForSingleObject(ready.handle, 4000);
    bool available = false;
    for (DWORD i = 0; i < raw->dwNumberOfItems; ++i) {
        WLAN_AVAILABLE_NETWORK_LIST* list = nullptr;
        status = WlanGetAvailableNetworkList(client.handle, &raw->InterfaceInfo[i].InterfaceGuid,
                                             0, nullptr, &list);
        if (status == ERROR_ACCESS_DENIED) return 2;
        if (status != ERROR_SUCCESS) continue;
        std::unique_ptr<WLAN_AVAILABLE_NETWORK_LIST,FreeWlan> networks(list);
        available = true;
        for (DWORD j = 0; j < list->dwNumberOfItems; ++j) {
            const auto& item = list->Network[j];
            const auto& name = item.dot11Ssid;
            if (!item.uNumberOfBssids || !name.uSSIDLength || name.uSSIDLength > DOT11_SSID_MAX_LENGTH) continue;
            std::string bytes(reinterpret_cast<const char*>(name.ucSSID), name.uSSIDLength);
            if (bytes.find_first_of("\r\n\0", 0, 3) != std::string::npos) continue;
            if (!MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, bytes.data(),
                                     static_cast<int>(bytes.size()), nullptr, 0)) continue;
            std::fwrite(bytes.data(), 1, bytes.size(), stdout);
            std::fputc('\n', stdout);
        }
    }
    return available ? 0 : 3;
}
