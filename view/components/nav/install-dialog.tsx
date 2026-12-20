import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { installInstructions } from './install-instructions';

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
        {installInstructions(iOS)}
      </DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Close</Button>
    </DialogActions>
  </Dialog>
);

export default InstallDialog;
