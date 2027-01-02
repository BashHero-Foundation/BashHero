export function moveToStart(textarea: HTMLTextAreaElement) {
    textarea.setSelectionRange(0, 0);
}

export function moveToEnd(textarea: HTMLTextAreaElement) {
    const end = textarea.value.length;
    textarea.setSelectionRange(end, end);
}

export function moveToNextWord(textarea: HTMLTextAreaElement) {
    const value = textarea.value;
    let position = textarea.selectionEnd;

    // find start of word, skip not word part 
    while (position < value.length && !/[a-zA-Z0-9_]/.test(value[position])) {
        position++;
    }

    // move to end of found word
    while (position < value.length && /[a-zA-Z0-9_]/.test(value[position])) {
        position++;
    }

    textarea.setSelectionRange(position, position);

}

export function moveToPreviousWord(textarea: HTMLTextAreaElement) {
    const value = textarea.value;
    let position = textarea.selectionStart;

    // find end of word, skip not word part
    while (position > 0  && !/[a-zA-Z0-9_]/.test(value[position - 1])) {
        position--;
    }

    // move to start of found word
    while (position > 0  && /[a-zA-Z0-9_]/.test(value[position - 1])) {
        position--;
    }

    textarea.setSelectionRange(position, position);

}
