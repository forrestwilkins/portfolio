// TODO: Add refresh button for certain pages

import {
  AutoAwesome,
  Clear,
  DarkMode,
  Fullscreen,
  HomeRounded,
  InstallMobile,
  SystemUpdateAlt,
  InvertColors,
  LightModeOutlined,
  MenuRounded,
  Pause,
  PlayArrow,
} from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  useColorScheme,
} from '@mui/material';
import { MouseEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useIsDarkMode } from '../../hooks/shared.hooks';
import { ripplesRef } from '../../pages/ripples/ripples.refs';
import { usePwaStore, install, applyUpdate } from '../../store/pwa.store';
import useAppStore from '../../store/app.store';
import { sleep } from '../../utils/shared.utils';
import { canvasRef } from '../shared/canvas/canvas.refs';
import { clearCanvas } from '../shared/canvas/canvas.utils';

const TopNav = () => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [isClearLoading, setIsClearLoading] = useState(false);

  const { installPrompt, update, online } = usePwaStore();
  const isCanvasPaused = useAppStore((state) => state.isCanvasPaused);
  const setIsCanvasPaused = useAppStore((state) => state.setIsCanvasPaused);
  const homeBackground = useAppStore((state) => state.homeBackground);
  const setHomeBackground = useAppStore((state) => state.setHomeBackground);

  const { setMode } = useColorScheme();
  const isDarkMode = useIsDarkMode();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const isDraw = location.pathname === '/draw';
  const isRipples = location.pathname === '/ripples';
  const iOS = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
  const showClearCanvas = isRipples || (isDraw && online);

  const modeToggleText = isDarkMode ? 'Light mode' : 'Dark mode';
  const PauseIcon = isCanvasPaused ? PlayArrow : Pause;

  const isPsych = homeBackground === 'psych';
  const BackgroundIcon = isPsych ? AutoAwesome : InvertColors;

  const handleModeToggleClick =
    (mode: 'light' | 'dark' | 'system' = isDarkMode ? 'light' : 'dark') =>
    async () => {
      setAnchorEl(null);
      await sleep(100);
      setMode(mode);
    };

  const handlePauseBtnClick = () => {
    setIsCanvasPaused(!isCanvasPaused);
    setAnchorEl(null);
  };

  const handleBackgroundToggleClick = () => {
    setHomeBackground(isPsych ? 'stars' : 'psych');
    setAnchorEl(null);
  };

  const handleClearCanvasClick = async () => {
    if (isDraw) {
      setIsClearLoading(true);
      const response = await fetch('/api/interactions/draw', {
        method: 'DELETE',
      }).catch(() => null);
      setIsClearLoading(false);
      if (!response?.ok) return;
    }
    ripplesRef.current = [];
    clearCanvas();
    setAnchorEl(null);
  };

  const renderModeToggleIcon = (isSystem = false) =>
    (isSystem ? !isDarkMode : isDarkMode) ? (
      <LightModeOutlined fontSize="small" sx={{ marginRight: '1.25ch' }} />
    ) : (
      <DarkMode
        sx={{
          transform: 'translateX(1px)',
          marginRight: '1.25ch',
          marginTop: 0.15,
        }}
        fontSize="small"
      />
    );

  return (
    <>
      {!isHome && (
        <Box position="fixed" left="12px" top="12px" zIndex={10} display="flex">
          <Button variant="contained" onClick={() => navigate('/')}>
            Home
          </Button>
        </Box>
      )}

      <Box position="fixed" right="12px" top="12px" zIndex={10} display="flex">
        <IconButton
          aria-label="Menu"
          onClick={(e: MouseEvent<HTMLButtonElement>) =>
            setAnchorEl(e.currentTarget)
          }
        >
          <MenuRounded />
        </IconButton>

        <Menu
          anchorEl={anchorEl}
          open={!!anchorEl}
          onClose={() => setAnchorEl(null)}
          sx={{ '& .MuiMenu-list': { minWidth: '180px' } }}
        >
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              navigate('/');
            }}
          >
            <HomeRounded fontSize="small" sx={{ marginRight: '1.25ch' }} />
            Home
          </MenuItem>

          {installPrompt && (
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                install();
              }}
            >
              <InstallMobile fontSize="small" sx={{ marginRight: '1.25ch' }} />
              Install app
            </MenuItem>
          )}
          {update && (
            <MenuItem onClick={applyUpdate}>
              <SystemUpdateAlt
                fontSize="small"
                sx={{ marginRight: '1.25ch' }}
              />
              Reload to update
            </MenuItem>
          )}

          {isRipples && !iOS && (
            <MenuItem onClick={() => canvasRef.current?.requestFullscreen()}>
              <Fullscreen fontSize="small" sx={{ marginRight: '1.25ch' }} />
              Fullscreen
            </MenuItem>
          )}

          {showClearCanvas && (
            <MenuItem
              onClick={handleClearCanvasClick}
              disabled={isClearLoading}
            >
              {isClearLoading ? (
                <CircularProgress
                  size={18}
                  sx={{ color: 'white', marginRight: '1.75ch' }}
                />
              ) : (
                <Clear fontSize="small" sx={{ marginRight: '1.25ch' }} />
              )}
              Clear canvas
            </MenuItem>
          )}

          {isRipples && (
            <MenuItem onClick={handlePauseBtnClick}>
              <PauseIcon fontSize="small" sx={{ marginRight: '1.25ch' }} />
              {isCanvasPaused ? 'Play' : 'Pause'} canvas
            </MenuItem>
          )}

          {isHome && (
            <MenuItem onClick={handleBackgroundToggleClick}>
              <BackgroundIcon fontSize="small" sx={{ marginRight: '1.25ch' }} />
              {isPsych ? 'Outer space' : 'Psychedelic'}
            </MenuItem>
          )}

          <MenuItem onClick={handleModeToggleClick()}>
            {renderModeToggleIcon()}
            {modeToggleText}
          </MenuItem>

          <MenuItem onClick={handleModeToggleClick('system')}>
            {renderModeToggleIcon(true)}
            System
          </MenuItem>
        </Menu>
      </Box>
    </>
  );
};

export default TopNav;
