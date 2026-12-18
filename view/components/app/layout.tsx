import { Box, Container, LinearProgress, SxProps } from '@mui/material';
import { ReactNode } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { SLOTS_PATH } from '../../routes/slots-path';
import useAppStore from '../../store/app.store';
import TopNav from '../nav/top-nav';

interface Props {
  children: ReactNode;
  sx?: SxProps;
}

const Layout = ({ children, sx }: Props) => {
  const isLoading = useAppStore((state) => state.isAppLoading);
  const { pathname } = useLocation();
  const isSlots = useMatch(SLOTS_PATH);

  if (isLoading) {
    return <LinearProgress sx={{ height: '100vh' }} />;
  }

  const renderContent = () => (
    <>
      {!isSlots && <TopNav />}
      {children}
    </>
  );

  if (pathname === '/ripples' || isSlots) {
    return <Box sx={sx}>{renderContent()}</Box>;
  }
  return <Container sx={sx}>{renderContent()}</Container>;
};

export default Layout;
