// components/EditorContext.jsx
import React, { createContext, useContext, useRef, useState } from "react";

const EditorContext = createContext(null);

export function EditorProvider({ children }) {
  const editorRef = useRef(null);
  const [currentFontSize, setCurrentFontSize] = useState('');

    const api = {
        exportFile: async () => {
            const editor = editorRef.current;
            if (editor && editor.exportFile) {
                return await editor.exportFile();
            }
            throw new Error('Редактор не готов или метод недоступен');
        },

        applyFontSize: (size) => {
            const editor = editorRef.current;
            if (editor && editor.activeEditor?.commands?.setFontSize) {
                editor.focus();
                editor.activeEditor.commands.setFontSize(size);
            }
        },
        editorRef,
        currentFontSize,
        setCurrentFontSize,
    };

    

    return (
        <EditorContext.Provider value={api}>
            {children}
        </EditorContext.Provider>
    );
}

export function useEditor() {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within an EditorProvider");
  return ctx;
}
