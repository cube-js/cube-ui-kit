import { Button } from '../../components/Button/Button';
import { DialogTrigger } from '../../components/Dialog/DialogTrigger';

import { ConfirmDeletionDialogForm } from './ConfirmDeletionDialogForm';

export function DialogFormApp() {
  return (
    <DialogTrigger>
      <Button>Delete the instance</Button>

      <ConfirmDeletionDialogForm name="instanceName" />
    </DialogTrigger>
  );
}
