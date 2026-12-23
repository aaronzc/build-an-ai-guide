import { localePageMetadata } from "@/lib/i18n/metadata";
import { PageView } from "@/views/PageView";

export const metadata = localePageMetadata("en", "/pc-parts");

export default function Page() {
  return <PageView locale="en" basePath="/pc-parts" />;
}
