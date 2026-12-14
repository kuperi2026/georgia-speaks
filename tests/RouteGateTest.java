package ge.georgiaspeaks.preview;
public final class RouteGateTest {
 public static void main(String[] args) {
  double south=RouteGate.distance(41.833,44.755,41.8523,44.744),approach=RouteGate.distance(41.843,44.750,41.8523,44.744);
  assert south>1600 && approach<1600:"fixtures enter Mtskheta zone";
  double fromStart=RouteGate.distance(41.833,44.755,41.7151,44.799);
  double newFromStart=RouteGate.distance(41.843,44.750,41.7151,44.799);
  assert RouteGate.approaching(south,approach,1600,15,fromStart,newFromStart):"northbound entry triggers";
  assert !RouteGate.approaching(south,approach,1600,15,newFromStart,fromStart):"reverse does not trigger";
  assert !RouteGate.approaching(1008,1002,1600,15,13000,13003):"jitter does not trigger";
  assert !RouteGate.approaching(south,approach,1600,150,fromStart,newFromStart):"inaccurate fix does not trigger";
  assert !RouteGate.approaching(Double.NaN,approach,1600,15,Double.NaN,newFromStart):"single fix does not trigger";
  System.out.println("RouteGate: 6 assertions passed");
 }
}
