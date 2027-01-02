export function useKeyboardShortcuts({handleEnter, handleAutocomplete, handleCtrlA, handleCtrlE}: {handleEnter: () => void, handleAutocomplete: () => void, handleCtrlA: () => void, handleCtrlE: () => void}) {

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        
         if (e.key === "Enter"){
            e.preventDefault();
            handleEnter();
            return;
        }


        // PASTE BLOCK
        // ctrl + v, ctrl + shift + v, shift + insert, cmd + v, cmd + shift + v
        const key = e.key.toLowerCase();

        const isPasteShortcut =
            ((e.ctrlKey || e.metaKey) && key === "v") ||
            (e.shiftKey && e.key === "Insert");

        if (isPasteShortcut) {
            e.preventDefault();
            console.log("Nie tak łatwo ;)");
            return;
        }

        if (e.key === "Tab"){
            e.preventDefault();
            handleAutocomplete()
        }


        if (e.ctrlKey && e.key.toLowerCase() === "a") {
            e.preventDefault();
            handleCtrlA();
            return;
        }

        if (e.ctrlKey && e.key.toLowerCase() === "e"){
            e.preventDefault();
            handleCtrlE();
            return;
            
        }


        if (e.ctrlKey && e.key === "d"){
            e.preventDefault();
            console.log("CTRL + d pressed")
        }
        if (e.altKey && e.key === "f"){
            e.preventDefault();
            console.log("ALT + f pressed")
        }

        if (e.key === "ArrowUp"){
            e.preventDefault();
            console.log("Arrow UP")
        }
        if (e.key === "ArrowDown"){
            e.preventDefault();
            console.log("Arrow DOWN")
        }


    };

    // OTHER PASTING METHODS

    // context menu paste event
    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        console.log("Nie tak łatwo ;)");
    };

    // drag and drop paste event
    const handleDrag = (e: React.DragEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
    };

    const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        console.log("Nie tak łatwo ;)");
    };

    // block context menu event
    const handleContextMenu = (e: React.MouseEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
    };

    return { handleKeyDown, handlePaste, handleDrag, handleDrop, handleContextMenu };

}