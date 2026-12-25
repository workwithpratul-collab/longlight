import { defineConfig, devices } from "@playwright/test";

// CHROME_PATH lets a machine use its own Chrome instead of Playwright's.
const launchOptions = {
  args: ["--enable-unsafe-swiftshader"], // draws the film on machines without a graphics chip
  ...(process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }),
};

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:4173", launchOptions },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
