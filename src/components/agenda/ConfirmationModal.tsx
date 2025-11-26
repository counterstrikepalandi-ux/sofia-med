import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";


interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | JSX.Element;
  message: React.ReactNode;
  onConfirm: () => void;
}

const ConfirmationModal = ({
  isOpen,
  onClose,
  title,
  message,
  onConfirm,
}: ConfirmationModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-background rounded-lg shadow-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {message}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} size="sm">
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm} size="sm">
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmationModal;
