import ExpoModulesCore
import MapKit

// Apple Maps place search and travel times. Both are free and need no key.
public class ApplePlacesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ApplePlaces")

    // Search places by name. `near` is [latitude, longitude] to bias results.
    AsyncFunction("search") { (query: String, near: [Double]?, radiusMeters: Double?, promise: Promise) in
      let request = MKLocalSearch.Request()
      request.naturalLanguageQuery = query
      request.resultTypes = [.pointOfInterest, .address]

      if let near = near, near.count == 2 {
        let radius = radiusMeters ?? 20000
        request.region = MKCoordinateRegion(
          center: CLLocationCoordinate2D(latitude: near[0], longitude: near[1]),
          latitudinalMeters: radius * 2,
          longitudinalMeters: radius * 2
        )
      }

      MKLocalSearch(request: request).start { response, _ in
        let items = response?.mapItems ?? []
        promise.resolve(items.prefix(25).map { ApplePlacesModule.describe($0) })
      }
    }.runOnQueue(.main)

    // Travel time in seconds for each leg [fromLat, fromLng, toLat, toLng].
    // -1 when Apple can't work one out.
    AsyncFunction("travelTimes") { (legs: [[Double]], mode: String, promise: Promise) in
      ApplePlacesModule.travelTimes(legs: legs, index: 0, mode: mode, results: [], promise: promise)
    }.runOnQueue(.main)
  }

  static func travelTimes(legs: [[Double]], index: Int, mode: String, results: [Double], promise: Promise) {
    if index >= legs.count {
      promise.resolve(results)
      return
    }

    let leg = legs[index]
    if leg.count != 4 {
      travelTimes(legs: legs, index: index + 1, mode: mode, results: results + [-1], promise: promise)
      return
    }

    let request = MKDirections.Request()
    request.source = MKMapItem(placemark: MKPlacemark(
      coordinate: CLLocationCoordinate2D(latitude: leg[0], longitude: leg[1])
    ))
    request.destination = MKMapItem(placemark: MKPlacemark(
      coordinate: CLLocationCoordinate2D(latitude: leg[2], longitude: leg[3])
    ))
    request.transportType = mode == "walk" ? .walking : .automobile

    MKDirections(request: request).calculateETA { response, _ in
      let seconds = response?.expectedTravelTime ?? -1
      ApplePlacesModule.travelTimes(legs: legs, index: index + 1, mode: mode, results: results + [seconds], promise: promise)
    }
  }

  static func describe(_ item: MKMapItem) -> [String: Any] {
    let placemark = item.placemark
    let street = [placemark.subThoroughfare, placemark.thoroughfare]
      .compactMap { $0 }
      .joined(separator: " ")
    let address = [street.isEmpty ? nil : street, placemark.locality, placemark.administrativeArea]
      .compactMap { $0 }
      .joined(separator: ", ")

    return [
      "name": item.name ?? "",
      "address": address,
      "latitude": placemark.coordinate.latitude,
      "longitude": placemark.coordinate.longitude,
      "city": placemark.locality ?? "",
      "neighborhood": placemark.subLocality ?? "",
      "phone": item.phoneNumber ?? "",
      "website": item.url?.absoluteString ?? "",
      "category": item.pointOfInterestCategory?.rawValue ?? "",
    ]
  }
}
