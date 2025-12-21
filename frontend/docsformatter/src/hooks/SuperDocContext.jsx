// components/EditorContext.jsx
import React, { createContext, useContext, useRef, useState } from "react";

const EditorContext = createContext(null);

export const DEFAULT_FONT_SIZE = '12';  
export const DEFAULT_FONT_FAMILY = 'Arial'; 



export function EditorProvider({ children }) {
       

    const editorRef = useRef(null);
    const [currentTextColor, setCurrentTextColor] = useState('#000000');
    const [currentLineHeight, setCurrentLineHeight] = useState(1.5);
    const [currentFontSize, setCurrentFontSize] = useState(DEFAULT_FONT_SIZE);
    const [currentFontFamily, setCurrentFontFamily] = useState(DEFAULT_FONT_FAMILY);
    const [currentBackgroundColor, setCurrentBackgroundColor] = useState('#FFFF00');

    const [currentLeftIndent, setCurrentLeftIndent] = useState(0);
    const [currentFirstLineIndent, setCurrentFirstLineIndent] = useState(0);
    const [currentRightIndent, setCurrentRightIndent] = useState(0);

    const [currentPageLeftMargin, setCurrentPageLeftMargin] = useState(3);
    const [currentPageRightMargin, setCurrentPageRightMargin] = useState(2);
    const [currentPageTopMargin, setCurrentPageTopMargin] = useState(2);
    const [currentPageBottomMargin, setCurrentPageBottomMargin] = useState(2);

    const [currentUsername, setCurrentUsername] = useState(localStorage.getItem('username') || null);
    const [token, setToken] = useState('');
    
    // Функция для применения отступов через прямое изменение DOM (неправильно, но работает визуально)
    const applyParagraphIndent = ({ left, firstLine, right }) => {
        const editor = editorRef.current?.activeEditor;
        if (!editor || !editor.view) return;

        const { state } = editor.view;
        const { from, to } = state.selection;

        state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.isBlock) {
            const domNode = editor.view.nodeDOM(pos);
            if (domNode instanceof HTMLElement) {
                if (left !== undefined) {
                domNode.style.marginLeft = left != null ? `${left}cm` : '0cm';
                }
                if (right !== undefined) {
                domNode.style.marginRight = right != null ? `${right}cm` : '0cm';
                }
                if (firstLine !== undefined) {
                // Первая строка — через команду (она работает)
                editor.commands.setTextIndent(firstLine != null ? `${firstLine}cm` : '');
                }
            }
            }
            return true;
        });
        // Обновляем контекст для меню
        if (left !== undefined) setCurrentLeftIndent(left ?? 0);
        if (firstLine !== undefined) setCurrentFirstLineIndent(firstLine ?? 0);
        if (right !== undefined) setCurrentRightIndent(right ?? 0);
    };

        // === ПРИМЕНЕНИЕ ПОЛЕЙ СТРАНИЦЫ ===
    const applyPageMargin = ({ left, right, top, bottom }) => {
        const editorEl = document.querySelector('.editor-element');
        if (!editorEl) return;

        if (left !== undefined) editorEl.style.paddingLeft = `${left}cm`;
        if (right !== undefined) editorEl.style.paddingRight = `${right}cm`;

        // Для верхнего и нижнего — если есть header/footer
        const header = document.querySelector('.pagination-section-header');
        const footer = document.querySelector('.pagination-section-footer');

        if (top !== undefined && header) header.style.height = `${top}cm`;
        if (bottom !== undefined && footer) footer.style.height = `${bottom}cm`;

        // Обновляем состояние
        if (left !== undefined) setCurrentPageLeftMargin(left);
        if (right !== undefined) setCurrentPageRightMargin(right);
        if (top !== undefined) setCurrentPageTopMargin(top);
        if (bottom !== undefined) setCurrentPageBottomMargin(bottom);
    };


    const api = {

        applyParagraphIndent,
        applyPageMargin,

        currentUsername,
        setCurrentUsername,
        token, setToken,

        currentLeftIndent,
        currentFirstLineIndent,
        currentRightIndent,
        currentPageLeftMargin,
        currentPageRightMargin,
        currentPageTopMargin,
        currentPageBottomMargin,

        // Setters (если нужны в DocumentEditor)
        setCurrentLeftIndent,
        setCurrentFirstLineIndent,
        setCurrentRightIndent,
        setCurrentPageLeftMargin,
        setCurrentPageRightMargin,
        setCurrentPageTopMargin,
        setCurrentPageBottomMargin,

        exportFile: async () => {
            const editor = editorRef.current;
            if (editor && editor.exportFile) {
                return await editor.exportFile();
            }
            throw new Error('Редактор не готов или метод недоступен');
        },
        applyTextColor: (color) => {
            const editor = editorRef.current;
            if (!editor?.activeEditor) return;

            editor.activeEditor.commands.setColor(color); // или setMark('color', color)
            setCurrentTextColor(color);
        },

        applyLineHeight: (size) => {
            const editor = editorRef.current;
            if (!editor?.activeEditor) return;

            editor.activeEditor.commands.setLineHeight(size);
            setCurrentLineHeight(size);
        },

        applyFontSize: (size) => {
            const editor = editorRef.current;
            if (!editor?.activeEditor) return;

            editor.activeEditor.commands.setFontSize(`${size}pt`);
            setCurrentFontSize(size);
        },
        
        applyFontFamily: (family) => {
            const editor = editorRef.current;
            if (!editor?.activeEditor) return;

            editor.activeEditor.commands.setFontFamily(family);
            setCurrentFontFamily(family);
        },

        applyTextBackgroundColor: (color) => {
            const editor = editorRef.current;
            if (!editor?.activeEditor) return;

            // Предполагаем, что в SuperDoc есть команда setHighlight или setMark для background
            // Если команды нет — смотри ниже альтернативу через transaction
            editor.activeEditor.commands.setHighlight(color || null); // null или '' — убрать фон
            setCurrentBackgroundColor(color || '#FFFFFF');
        },
        
        editorRef,
        currentFontSize,
        setCurrentFontSize,
        currentFontFamily,
        setCurrentFontFamily,
        currentLineHeight, 
        setCurrentLineHeight,
        currentTextColor,
        setCurrentTextColor,
        currentBackgroundColor,
        setCurrentBackgroundColor, 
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