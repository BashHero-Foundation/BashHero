export function useKeyboardShortcuts(
    {
        handleEnter, 
        handleAutocomplete, 
        handleCtrlA, 
        handleCtrlE, 
        handleAltF,
        handleAltB,
        category, 
        addPenaltyTime
    }: 
    {
        handleEnter: () => void, 
        handleAutocomplete: () => void, 
        handleCtrlA: () => void, 
        handleCtrlE: () => void, 
        handleAltF: () => void,
        handleAltB: () => void,
        category: string,
        addPenaltyTime: (seconds: number) => void;
}) {

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        
        // ENTER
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
        
        // TAB
        if (e.key === "Tab"){
            e.preventDefault();
            handleAutocomplete()
        }


        // -- BASH SHORTCUTS -- 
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

         if (e.altKey && e.key === "f"){
            e.preventDefault();
            handleAltF();
            return;
        }

        if (e.altKey && e.key === "b"){
            e.preventDefault();
            handleAltB();
            return;
        }


        if (e.ctrlKey && e.key === "d"){
            e.preventDefault();
            console.log("CTRL + d pressed")
        }


        // ARROWS
        if (e.key === "ArrowUp"){
            e.preventDefault();
        }
        if (e.key === "ArrowDown"){
            e.preventDefault();
        }

        if (e.key === "ArrowRight"){
            if (category === "shortcuts") {
                addPenaltyTime(2);
            }
        }
        if (e.key === "ArrowLeft"){
            if (category === "shortcuts") {
                addPenaltyTime(2);
            }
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