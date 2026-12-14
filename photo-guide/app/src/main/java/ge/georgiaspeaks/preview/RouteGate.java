package ge.georgiaspeaks.preview;
final class RouteGate {
    int next=1;
    
    static double distance(double a,double b,double c,double d) {
        double x=Math.toRadians(c-a),y=Math.toRadians(d-b);
        double u=Math.sin(x/2)*Math.sin(x/2)+Math.cos(Math.toRadians(a))*Math.cos(Math.toRadians(c))*Math.sin(y/2)*Math.sin(y/2);
        return 12742000*Math.asin(Math.sqrt(Math.min(1,u)));
    }
    static boolean approaching(double previous,double current,double radius,double accuracy,double fromPrevious,double nowFromPrevious) {
        return accuracy<=90 && previous>current+12 && current<=radius && nowFromPrevious>fromPrevious+8;
    }
    void reset(){next=1;}
}

