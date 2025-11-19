// components/DocumentEditor.jsx
import { SuperDoc, Extensions } from '@harbour-enterprises/superdoc';
import '@harbour-enterprises/superdoc/style.css';
import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { useEditor } from '../hooks/SuperDocContext';
import "../styles/DocumentEditor.css"


const SuperDocEditor = forwardRef(({ initialData }, ref) => {
    const containerRef = useRef(null);
    const { editorRef, setCurrentFontSize } = useEditor();

    useEffect(() => {
        if (!containerRef.current) return;

        // Уничтожаем предыдущий экземпляр
        if (editorRef.current) {
            editorRef.current.destroy();
            editorRef.current = null;
        }

        // Создаём новый редактор с новым документом
        const config = {
            selector: containerRef.current,
            placeholder: 'Начни писать...',
            pagination: true,
            loadStyles: true,
            disableContextMenu: true,
            editorExtensions: [  ],
            onReady: () => {
                console.log('SuperDoc готов');
            },
            
            onTransaction: ({ editor: activeEditor, transaction }) => {
                if (!transaction.selectionSet) return;

                const { state } = activeEditor;
                const { from, to, empty } = state.selection;
                let fontSize = '';

                const getFontSizeAtPos = (pos) => {
                    const $pos = state.doc.resolve(Math.max(0, Math.min(pos, state.doc.content.size - 1)));
                    const marks = $pos.marks();
                    const parent = $pos.parent;

                    // 1. Inline marks
                    for (const m of marks) {
                        if (m.attrs?.fontSize) return m.attrs.fontSize.replace('pt', '');
                    }

                    // 2. Атрибуты узла
                    if (parent.attrs?.fontSize) return parent.attrs.fontSize.replace('pt', '');

                    // 3. Стили абзаца/символа
                    if (parent.attrs?.paragraphStyle) {
                        const s = activeEditor.styles?.get(parent.attrs.paragraphStyle);
                        if (s?.fontSize) return s.fontSize.replace('pt', '');
                    }
                    if (parent.attrs?.characterStyle) {
                        const s = activeEditor.styles?.get(parent.attrs.characterStyle);
                        if (s?.fontSize) return s.fontSize.replace('pt', '');
                    }

                    return '';
                };

                if (!empty) {
                    const sizes = new Set();
                    let step = Math.max(1, Math.floor((to - from) / 20)); // проверяем до 20 точек
                    for (let i = from; i < to; i += step) {
                        const size = getFontSizeAtPos(i);
                        if (size) sizes.add(size);
                    }
                    if (sizes.size === 1) fontSize = [...sizes][0];
                } else {
                    fontSize = getFontSizeAtPos(from);
                }

                setCurrentFontSize(fontSize);
            },
        };

        if (initialData) {
            config.document = initialData; // File или Blob
        }

        const editor = new SuperDoc(config);
        editorRef.current = editor;

        editor.exportFile = async () => {
            return await editor.activeEditor.exportDocx(); 
        };

        editor.applyFontSize = (size) => {
            editor.focus()
            editorRef.current?.activeEditor.commands.setFontSize(size);
        };

        
    }, [initialData, editorRef]);
    // Пробрасываем API наружу
    useImperativeHandle(ref, () => editorRef.current || {}, [editorRef]);

    return (
        <div
            ref={containerRef}
            className="flex-1 border p-4 rounded-xl shadow bg-white main-editor-cont"
            style={{ minHeight: '400px' }}
        />
    );
});

SuperDocEditor.displayName = 'SuperDocEditor';

export default SuperDocEditor;