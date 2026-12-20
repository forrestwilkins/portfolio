import { Box, Container, SxProps } from '@mui/material';
import { ReactNode } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { SLOTS_PATH } from '../../routes/slots-path';
import useAppStore from '../../store/app.store';
import { usePwaStore } from '../../store/pwa.store';
import TopNav from '../nav/top-nav';

interface Props {
  children: ReactNode;
  sx?: SxProps;
}

const Layout = ({ children, sx }: Props) => {
  const token = useAppStore((state) => state.token);
  const online = usePwaStore((state) => state.online);
  const { pathname } = useLocation();
  const isSlots = useMatch(SLOTS_PATH);

  const isDraw = pathname === '/draw';
  const unavailable = isDraw && (!online || !token);

  const renderContent = () => (
    <>
      {!isSlots && <TopNav />}
      {unavailable ? (
        <div
          className="flex min-h-dvh items-center justify-center text-center"
          role="status"
        >
          {online
            ? 'Connecting to Live Canvas…'
            : 'You’re offline. This page will reconnect automatically.'}
        </div>
      ) : (
        children
      )}
      {!online && !unavailable && !isSlots && (
        <span
          role="status"
          className="bg-background/90 fixed bottom-3 left-3 rounded px-2 py-1 font-mono text-xs"
        >
          Offline
        </span>
      )}
    </>
  );

  if (pathname === '/ripples' || isSlots || unavailable) {
    return <Box sx={sx}>{renderContent()}</Box>;
  }
  return <Container sx={sx}>{renderContent()}</Container>;
};

export default Layout;
