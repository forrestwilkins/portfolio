import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

const instructions = (iOS: boolean) => {
  if (!window.isSecureContext) {
    return 'Open this site over HTTPS to install the app.';
  }
  if (iOS) {
    return 'In Safari, tap Share, choose Add to Home Screen, then tap Add. If you see Open as Web App, leave it on.';
  }
  if (/Android/.test(navigator.userAgent)) {
    return 'In Chrome, open the ⋮ menu, tap Add to Home screen, then choose Install if available.';
  }
  if (
    /Macintosh/.test(navigator.userAgent) &&
    /Version\/.+Safari/.test(navigator.userAgent)
  ) {
    return 'In Safari, choose File → Add to Dock, then click Add.';
  }
  return 'Look for an install icon in the address bar. In Chrome, open ⋮ → Cast, save, and share → Install page as app. If the option is missing, check whether the app is already installed.';
};

interface Props {
  iOS: boolean;
  onClose: () => void;
}

const InstallDialog = ({ iOS, onClose }: Props) => (
  <Dialog
    open
    onClose={onClose}
    maxWidth="xs"
    aria-labelledby="install-title"
    aria-describedby="install-instructions"
  >
    <DialogTitle id="install-title">Install Forrest Wilkins</DialogTitle>
    <DialogContent>
      <DialogContentText id="install-instructions">
        {instructions(iOS)}
      </DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Close</Button>
    </DialogActions>
  </Dialog>
);

export default InstallDialog;
