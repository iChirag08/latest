import * as Icons from 'lucide-react';

export const Lucide = ({ name, className }) => {
  const Icon = Icons[name];
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore -- dynamic component
  return <Icon className={className} />;
};
