// Compile for Intel and Apple silicon. Only the SSID list crosses the process boundary.
import CoreLocation
import CoreWLAN
import Foundation

func scan() -> Never {
    guard let adapter = CWWiFiClient.shared().interface(), adapter.powerOn() else { exit(3) }
    do {
        let networks = try adapter.scanForNetworks(withSSID: nil)
        let names = Set(networks.compactMap { network -> String? in
            guard let name = network.ssid, !name.isEmpty,
                  name.rangeOfCharacter(from: .newlines) == nil else { return nil }
            return name
        })
        if !networks.isEmpty && names.isEmpty { exit(2) }
        for name in names { print(name) }
        exit(0)
    } catch { exit(3) }
}

final class Picker: NSObject, CLLocationManagerDelegate {
    let manager = CLLocationManager()
    var requested = false
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .notDetermined:
            if !requested {
                requested = true
                manager.requestWhenInUseAuthorization()
            }
        case .restricted, .denied: exit(2)
        case .authorizedAlways: scan()
        default:
            // Both forms of foreground authorization allow Wi-Fi discovery.
            if manager.authorizationStatus.rawValue == 4 { scan() }
            exit(2)
        }
    }
}
let picker = Picker()
picker.manager.delegate = picker
picker.locationManagerDidChangeAuthorization(picker.manager)
RunLoop.main.run()
