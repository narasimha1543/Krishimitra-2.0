/** Language selector — available on every screen, including before sign-in. */
import { Globe } from "lucide-react";
import { LANGUAGES, useI18n, type LanguageCode } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  // Radix SelectValue renders empty until the menu is opened once; pass the
  // selected language explicitly so the control always shows its value.

  return (
    <div className="flex items-center gap-2">
      <Globe className="size-4 text-muted-foreground" aria-hidden="true" />
      <Select value={language} onValueChange={(value) => setLanguage(value as LanguageCode)}>
        <SelectTrigger className="h-11 w-[110px] sm:w-[140px]" aria-label={t("selectLanguage")}>
          <SelectValue>
            {LANGUAGES.find((item) => item.code === language)?.native ?? LANGUAGES[0].native}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {LANGUAGES.map((item) => (
            <SelectItem key={item.code} value={item.code}>
              {item.native}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
