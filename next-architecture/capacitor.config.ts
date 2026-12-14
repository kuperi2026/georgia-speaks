import type { CapacitorConfig } from '@capacitor/cli'
const config:CapacitorConfig={
 appId:'ge.georgiaspeaks.tour',
 appName:'Georgia Speaks',
 webDir:'out',
 android:{useLegacyBridge:true},
 server:{androidScheme:'https'}
}
export default config
