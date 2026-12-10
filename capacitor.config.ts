import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.hrms.portal",
  appName: "HRMS Employee Portal",
  webDir: "public",
  server: {
    url: "http://192.168.0.12:3000",
    cleartext: true,
  },
};

export default config;
