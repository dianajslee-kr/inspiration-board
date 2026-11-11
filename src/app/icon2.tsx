// 192×192 app icon: Chrome needs this size (plus 512) to offer "Install app" on the Mac.
import { ImageResponse } from "next/og";
import { IconArt } from "./icon-art";

export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<IconArt size={192} />, { ...size });
}
