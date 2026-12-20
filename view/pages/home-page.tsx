import { useEffect, useState } from 'react';
import HomeBackgroundCanvas from '../components/home/home-background';
import HomeLink from '../components/home/home-link';
import { usePwaStore } from '../store/pwa.store';
import useAppStore from '../store/app.store';

const LINKS = [
  {
    label: 'Praxis - Chat Based CDM',
    to: 'https://praxis-app.org/i/4ed2a9ec',
    external: true,
  },
  { label: 'Rust in the Age of AI', to: '/rust-in-the-age-of-ai' },
  { label: 'Live Canvas', to: '/draw' },
  { label: 'Color Grid', to: '/color-grid' },
  { label: 'Ripples', to: '/ripples' },
];

const HomePage = () => {
  const online = usePwaStore((state) => state.online);
  const token = useAppStore((state) => state.token);
  const [time, setTime] = useState<string>();

  useEffect(() => {
    if (!token || !online) {
      return;
    }
    const init = async () => {
      const result = await fetch('/api/health', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data: { timestamp: string } = await result.json();
      // Rendered in the viewer's own timezone
      setTime(new Date(data.timestamp).toLocaleString());
    };
    void init().catch(() => setTime(undefined));
  }, [token, online]);

  return (
    <div className="relative z-0 flex flex-col pt-5 pl-17.5 lg:pt-0 lg:pl-3">
      <HomeBackgroundCanvas />

      <p className="text-muted-foreground font-mono text-sm tracking-[0.28em] uppercase">
        Forrest Wilkins
      </p>

      <nav className="mt-7 flex flex-col gap-7 md:mt-8 md:gap-6">
        {LINKS.map(({ external, label, to }) => (
          <HomeLink key={to} label={label} to={to} external={external} />
        ))}
      </nav>

      {online && time && (
        <p className="text-muted-foreground hover:text-foreground fixed right-2.5 bottom-2.5 font-mono text-[8px] transition-colors duration-300">
          {time}
        </p>
      )}
    </div>
  );
};

export default HomePage;
