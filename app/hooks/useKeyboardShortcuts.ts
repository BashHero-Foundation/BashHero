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

        // CTRL + V - paste not allowed
        if (e.ctrlKey && e.key === "v"){
            e.preventDefault();
            console.log("Nie tak łatwo ;)")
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

    return { handleKeyDown };

}