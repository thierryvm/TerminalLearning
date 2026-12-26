/**
 * The address /app/machine. What it shows is <MachineHost>, drawn by the layout
 * and not here: a machine must outlive the page, or reading a lesson again
 * would throw a repair away (seen by Thierry on his phone, 26/12/2026).
 */
import { Helmet } from 'react-helmet-async';
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { useLocale } from '@/app/i18n/locale';

export function MachinePage() {
  useNoIndex();
  return <Helmet><title>{MACHINE_COPY[useLocale()].metaTitle}</title></Helmet>;
}
