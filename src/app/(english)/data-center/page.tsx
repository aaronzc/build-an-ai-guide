import { localePageMetadata } from "@/lib/i18n/metadata";
import { PageView } from "@/views/PageView";

export const metadata = localePageMetadata("en", "/data-center");

export default function Page() {
  return <PageView locale="en" basePath="/data-center" />;
}
