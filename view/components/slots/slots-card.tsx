import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../../utils/shared.utils';

const SlotsCard = ({
  className,
  ...props
}: ComponentPropsWithoutRef<'section'>) => (
  <section className={cn('slots-card', className)} {...props} />
);

export default SlotsCard;
