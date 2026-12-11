import fs from "fs";
import path from "path";

const rootDir = process.cwd();
const androidResDir = path.join(rootDir, "android", "app", "src", "main", "res");
const manifestPath = path.join(
  rootDir,
  "android",
  "app",
  "src",
  "main",
  "AndroidManifest.xml"
);

if (!fs.existsSync(manifestPath)) {
  console.error("AndroidManifest.xml not found. Run `npx cap add android` first.");
  process.exit(1);
}

// 1. Ensure all permissions & hardware features for Voice, Camera, Location, Notifications
let manifest = fs.readFileSync(manifestPath, "utf8");

if (!manifest.includes("android:usesCleartextTraffic")) {
  manifest = manifest.replace(
    "<application",
    '<application\n        android:usesCleartextTraffic="true"'
  );
}

const permissions = [
  "android.permission.INTERNET",
  "android.permission.ACCESS_NETWORK_STATE",
  "android.permission.RECORD_AUDIO",
  "android.permission.MODIFY_AUDIO_SETTINGS",
  "android.permission.CAMERA",
  "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.WAKE_LOCK",
  "android.permission.VIBRATE",
  "android.permission.POST_NOTIFICATIONS",
];

const permissionTags = permissions
  .filter((perm) => !manifest.includes(`android:name="${perm}"`))
  .map((perm) => `    <uses-permission android:name="${perm}" />`);

const features = [
  { name: "android.hardware.camera", required: "false" },
  { name: "android.hardware.microphone", required: "false" },
  { name: "android.hardware.location.gps", required: "false" },
];

const featureTags = features
  .filter((f) => !manifest.includes(`android:name="${f.name}"`))
  .map(
    (f) =>
      `    <uses-feature android:name="${f.name}" android:required="${f.required}" />`
  );

const additions = [...permissionTags, ...featureTags].join("\n");
if (additions) {
  manifest = manifest.replace("</manifest>", `${additions}\n</manifest>`);
}

fs.writeFileSync(manifestPath, manifest, "utf8");
console.log("Updated AndroidManifest.xml with HUMU AI permissions.");

// 2. Apply HUMU AI icon assets cleanly
const icon512 = path.join(rootDir, "public", "pwa-512x512.png");
const icon192 = path.join(rootDir, "public", "pwa-192x192.png");

if (fs.existsSync(icon512) || fs.existsSync(icon192)) {
  const highRes = fs.existsSync(icon512) ? icon512 : icon192;
  const stdRes = fs.existsSync(icon192) ? icon192 : icon512;

  const mipmaps = [
    { dir: "mipmap-mdpi", src: stdRes },
    { dir: "mipmap-hdpi", src: stdRes },
    { dir: "mipmap-xhdpi", src: stdRes },
    { dir: "mipmap-xxhdpi", src: highRes },
    { dir: "mipmap-xxxhdpi", src: highRes },
  ];

  for (const bucket of mipmaps) {
    const dirPath = path.join(androidResDir, bucket.dir);
    if (!fs.existsSync(dirPath)) continue;
    for (const fileName of [
      "ic_launcher.png",
      "ic_launcher_round.png",
      "ic_launcher_foreground.png",
    ]) {
      fs.copyFileSync(bucket.src, path.join(dirPath, fileName));
    }
  }
  console.log("Applied HUMU AI launcher icons.");
}

// 3. Set dark obsidian adaptive icon background (#080713)
const bgColorXmlPath = path.join(
  androidResDir,
  "values",
  "ic_launcher_background.xml"
);
if (fs.existsSync(path.dirname(bgColorXmlPath))) {
  fs.writeFileSync(
    bgColorXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#080713</color>\n</resources>\n`,
    "utf8"
  );
  console.log("Updated adaptive icon background color to #080713.");
}
