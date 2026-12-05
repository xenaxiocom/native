// xenaxio (step 151 C): the Rooms tab — the company of the open Xenaxio account, as the
// Rooms section of the web client (no company rail; XenRooms has that). The screens are the
// XenRooms package's (vendor/rooms-native); the theme follows the app's light or dark and
// the company's colour, the language the app's (German or English, else English).
import { createTranslator, pickLocale, RoomsI18nProvider, RoomsStack, RoomsThemeProvider, roomsTheme } from '@xenaxio/rooms-native';
import { useMemo } from 'react';
import { useResolvedTheme } from '../../theme/colors';
import { useLocaleStore } from '../../stores/locale-store';
import { roomsClientOf, useRoomsStore } from './store';

export default function RoomsTab() {
  const company = useRoomsStore((s) => s.company);
  const dark = useResolvedTheme() === 'dark';
  const appLocale = useLocaleStore((s) => s.locale);
  const locale = pickLocale([appLocale]);
  const t = useMemo(() => createTranslator(locale), [locale]);
  const theme = useMemo(
    () => roomsTheme(dark, { color: company?.portal?.color, text: company?.portal?.colorText }),
    [dark, company?.portal?.color, company?.portal?.colorText],
  );
  if (!company) return null;
  return (
    <RoomsThemeProvider theme={theme}>
      <RoomsI18nProvider locale={locale} t={t}>
        {/* A new stack per account: its rooms, not the last company's. */}
        <RoomsStack key={company.accountId} client={roomsClientOf(company)} host={company.host} title={company.company} />
      </RoomsI18nProvider>
    </RoomsThemeProvider>
  );
}
