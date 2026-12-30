import { Gallery } from "@/components/gallery";

export const metadata = {
  title: "Backgrounds",
  description: "Preview and download full-resolution backgrounds for your next interface.",
};

export default function BackgroundsPage() {
  return <Gallery mode="backgrounds" />;
}
