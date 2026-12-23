import { localePageMetadata } from "@/lib/i18n/metadata";
import { PageView } from "@/views/PageView";

export const metadata = localePageMetadata("en", "/ai-training");

export default function Page() {
  return <PageView locale="en" basePath="/ai-training" />;
}
