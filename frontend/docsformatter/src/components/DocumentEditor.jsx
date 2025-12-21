import { SuperDoc, Extensions } from '@harbour-enterprises/superdoc';
import '@harbour-enterprises/superdoc/style.css';
import { useCallback, useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { useEditor, DEFAULT_FONT_SIZE, DEFAULT_FONT_FAMILY } from '../hooks/SuperDocContext';
import "../styles/DocumentEditor.css";
import Ruler from './UI/Ruler/Ruler';



const SuperDocEditor = forwardRef(({ initialData }, ref) => {
    const containerRef = useRef(null);
    const { editorRef, setCurrentBackgroundColor, 
        setCurrentTextColor, setCurrentLineHeight, 
        setCurrentFontSize, setCurrentFontFamily,
        setCurrentLeftIndent, currentLeftIndent,
        setCurrentFirstLineIndent, currentFirstLineIndent,
        setCurrentRightIndent, currentRightIndent,
        setCurrentPageLeftMargin, setCurrentPageRightMargin,
        setCurrentPageTopMargin, setCurrentPageBottomMargin
    } = useEditor();

    const [paragraphIndentInfo, setParagraphIndentInfo] = useState([]);
    const [inputLeft, setInputLeft] = useState('');
    const [inputFirst, setInputFirst] = useState('');
    const [inputRight, setInputRight] = useState('');
    const [inputAlign, setInputAlign] = useState('left'); // английские значения

    // Функции шрифта
    const getStyleAtPosition = (editor, pos) => {
        const state = editor.state;
        const $pos = state.doc.resolve(Math.max(0, Math.min(pos, state.doc.content.size - 1)));
        const marks = $pos.marks();
        const parent = $pos.parent;
        return { marks, parent, state, editor };
    };

    const extractFontSize = ({ marks, parent, editor }) => {
        for (const m of marks) {
            if (m.attrs?.fontSize) return m.attrs.fontSize.replace('pt', '');
        }
        if (parent.attrs?.fontSize) return parent.attrs.fontSize.replace('pt', '');
        const extractFromStyle = (styleAttr) => {
            if (parent.attrs?.[styleAttr]) {
                const s = editor.styles?.get(parent.attrs[styleAttr]);
                if (s?.fontSize) return s.fontSize.replace('pt', '');
            }
            return null;
        };
        return extractFromStyle('paragraphStyle') || extractFromStyle('characterStyle') || '';
    };

    const extractFontFamily = ({ marks, parent, editor }) => {
        for (const m of marks) {
            if (m.attrs?.fontFamily) return m.attrs.fontFamily;
        }
        if (parent.attrs?.fontFamily) return parent.attrs.fontFamily;
        const extractFromStyle = (styleAttr) => {
            if (parent.attrs?.[styleAttr]) {
                const s = editor.styles?.get(parent.attrs[styleAttr]);
                if (s?.fontFamily) return s.fontFamily;
            }
            return null;
        };
        return extractFromStyle('paragraphStyle') || extractFromStyle('characterStyle') || '';
    };

    const extractTextColor = ({ marks, parent, editor }) => {
        for (const m of marks) {
            if (m.type.name === 'textStyle' && m.attrs?.color) return m.attrs.color;
        }
        // Если цвет в attrs узла или стиле
        return parent.attrs?.color || '#000000';
    };

    const pxToUnitless = (lineHeightPX, fontSizePX) => Number(lineHeightPX / fontSizePX).toFixed(2);

    const extractLineHeight = ({ marks, parent, editor }) => {
        // Предполагая, что lineHeight хранится в attrs узла (paragraph/heading) или в стилях
        if (parent.attrs?.lineHeight) return parent.attrs.lineHeight;  // e.g. '1.5'
        // Или из computedStyle DOM, если хранится в CSS:
        const domAtPos = editor.view.domAtPos(editor.state.selection.from);
        const element = domAtPos.node.parentElement;  // Найти блок
        const style = window.getComputedStyle(element);
        return pxToUnitless(parseFloat(style.lineHeight), parseFloat(style.fontSize)) || '';  // Нормализовать, если нужно
    };

    const extractBGFontColor = ({marks, parent, editor}) =>{
        
        for (const m of marks) {
            if (m.type.name === 'highlight' && m.attrs?.color) return m.attrs.color;
        }
        // Если цвет в attrs узла или стиле
        return parent.attrs?.color || '#FFFFFF';
    }

    const getCurrentValuesAtPosition = (editor, pos) => {
        const styleData = getStyleAtPosition(editor, pos);
        return {
            fontSize: extractFontSize(styleData),
            fontFamily: extractFontFamily(styleData),
            lineHeight: extractLineHeight(styleData),
            fontColor: extractTextColor(styleData),
            bgFontColor: extractBGFontColor(styleData)
        };
    };

    const cmToPx = (cm) => cm * 37.8;
    const pxToCm = (px) => px / 37.8;

    const updateIndentsAndMargins = () => {
        const editor = editorRef.current?.activeEditor;
        if (!editor) return;

        const { state } = editor.view;
        const { from, to, empty } = state.selection;

        const selectedBlocks = [];

        // Собираем блоки в выделении
        state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.isBlock && ['paragraph', 'heading', 'list_item'].includes(node.type.name)) {
                selectedBlocks.push({ node, pos });
            }
            return true;
        });

        // Если выделение пустое — берём блок под курсором (ИСПРАВЛЕНИЕ: безопасно)
        if (selectedBlocks.length === 0 && empty) {
            const $pos = state.doc.resolve(from);
            
            // ИСПРАВЛЕНИЕ: Проверяем, не находимся ли в root (from === 0 или depth === 0)
            if (from === 0 || $pos.depth === 0) {
            // Fallback: берём первый дочерний блок root
                const firstChildPos = 0; // Позиция перед первым ребёнком root
                const firstChild = state.doc.maybeChild(0); // Первый ребёнок root
                if (firstChild && firstChild.isBlock && ['paragraph', 'heading', 'list_item'].includes(firstChild.type.name)) {
                    selectedBlocks.push({ node: firstChild, pos: firstChildPos });
                }
            } else {
            // Безопасно получаем родителя без before(depth)
                const parent = $pos.parent;
                const parentOffset = $pos.parentOffset; // Оffset внутри родителя
                const parentPos = $pos.pos - parentOffset; // Позиция начала родителя (безопасно)
            
                if (parent.isBlock && ['paragraph', 'heading', 'list_item'].includes(parent.type.name)) {
                    selectedBlocks.push({ node: parent, pos: parentPos });
                }
            }
        }

        const leftValues = new Set();
        const firstLineValues = new Set();
        const rightValues = new Set();

        selectedBlocks.forEach(({ pos }) => {
            const domNode = editor.view.nodeDOM(pos);
            if (!domNode) return;

            const style = window.getComputedStyle(domNode);
            const parsePx = (v) => parseFloat(v) || 0;

            const marginLeft = pxToCm(parsePx(style.marginLeft));
            const textIndent = pxToCm(parsePx(style.textIndent));
            const marginRight = pxToCm(parsePx(style.marginRight));

            leftValues.add(Number(marginLeft.toFixed(2)));
            firstLineValues.add(Number(textIndent.toFixed(2)));
            rightValues.add(Number(marginRight.toFixed(2)));
        });

        // Устанавливаем значения только если они одинаковые
        setCurrentLeftIndent(leftValues.size === 1 ? Array.from(leftValues)[0] : 0);
        setCurrentFirstLineIndent(firstLineValues.size === 1 ? Array.from(firstLineValues)[0] : 0);
        setCurrentRightIndent(rightValues.size === 1 ? Array.from(rightValues)[0] : 0);

        // === 2. Обновляем поля страницы (из CSS контейнера) ===
        const editorEl = document.querySelector('.editor-element');
        if (editorEl) {
            const style = window.getComputedStyle(editorEl);
            const pxToCm = (px) => (parseFloat(px) || 0) / 37.8; // ~37.8 px = 1 см

            setCurrentPageLeftMargin(pxToCm(style.paddingLeft).toFixed(2));
            setCurrentPageRightMargin(pxToCm(style.paddingRight).toFixed(2));

            // Верхнее и нижнее — по твоей структуре
            const header = document.querySelector('.pagination-section-header');
            const footer = document.querySelector('.pagination-section-footer');
            if (header) setCurrentPageTopMargin(pxToCm(parseFloat(window.getComputedStyle(header).height)).toFixed(2));
            if (footer) {
                const style = window.getComputedStyle(footer);
                console.log(parseFloat(style.height) + parseFloat(style.marginBottom))
                setCurrentPageBottomMargin(pxToCm(parseFloat(style.height) + parseFloat(style.marginBottom)).toFixed(2));
            }
               
        }
    };

    const handleSelectionChange = (editor, from, to, empty) => {
        if (empty) {
            const values = getCurrentValuesAtPosition(editor, from);
            setCurrentFontSize(values.fontSize || DEFAULT_FONT_SIZE);
            setCurrentFontFamily(values.fontFamily || DEFAULT_FONT_FAMILY);
            setCurrentLineHeight(values.lineHeight || 1);
            setCurrentTextColor(values.fontColor || "#000000")
            setCurrentBackgroundColor(values.bgFontColor || "#FFFFFF")
        } else {
            let fontSizeSet = new Set();
            let fontFamilySet = new Set();
            let lineHeightSet = new Set();
            let fontColorSet = new Set();
            let backgroundColorSet = new Set();
            const step = Math.max(1, Math.floor((to - from) / 20));
            for (let i = from; i < to; i += step) {
                const values = getCurrentValuesAtPosition(editor, i);
                if (values.fontSize) fontSizeSet.add(values.fontSize);
                if (values.fontFamily) fontFamilySet.add(values.fontFamily);
                if (values.lineHeight) lineHeightSet.add(values.lineHeight);
                if (values.fontColor) fontColorSet.add(values.fontColor);
                if(values.bgFontColor) backgroundColorSet.add(values.bgFontColor);
            }
            setCurrentFontSize(fontSizeSet.size === 1 ? [...fontSizeSet][0] : '');
            setCurrentFontFamily(fontFamilySet.size === 1 ? [...fontFamilySet][0] : ''); // ← исправлено
            setCurrentLineHeight(lineHeightSet.size === 1 ? [...lineHeightSet][0] : '');
            setCurrentTextColor(fontColorSet.size === 1 ? [...fontColorSet][0] : '')
            setCurrentBackgroundColor(backgroundColorSet.size === 1 ? [...backgroundColorSet][0] : '');
        }
    };

    const updateParagraphIndentInfo = (editor) => {
        if (!editor || !editor.view) {
            setParagraphIndentInfo([]);
            setInputLeft('');
            setInputFirst('');
            setInputRight('');
            setInputAlign('left');
            return;
        }

        const { state } = editor;
        const { from, to, empty } = state.selection;

        const paragraphs = new Map();

        const collectParagraph = (pos) => {
            const domAtPos = editor.view.domAtPos(pos);
            let element = domAtPos.node.nodeType === Node.ELEMENT_NODE ? domAtPos.node : domAtPos.node.parentElement;

            while (element && !['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI'].includes(element.tagName)) {
                element = element.parentElement;
            }

            if (!element) return;

            const style = window.getComputedStyle(element);

            const parsePx = (val) => parseFloat(val) || 0;
            const pxToPt = (px) => px * 72 / 96;
            const ptToCm = (pt) => {
                if (pt === 0) return '0';
                const cm = pt / 28.3464567;
                return cm.toFixed(2).replace(/\.00$/, '');
            };

            const leftCm = ptToCm(pxToPt(parsePx(style.paddingLeft)));
            const rightCm = ptToCm(pxToPt(parsePx(style.paddingRight)));
            const firstCmRaw = ptToCm(pxToPt(parsePx(style.textIndent)));
            const firstCm = firstCmRaw.startsWith('-') ? '−' + firstCmRaw.slice(1) : firstCmRaw;

            const alignMap = {
                left: 'по левому краю',
                center: 'по центру',
                right: 'по правому краю',
                justify: 'по ширине'
            };
            const textAlignDisplay = alignMap[style.textAlign] || 'по левому краю';

            const start = state.doc.resolve(pos).start();
            if (!paragraphs.has(start)) {
                paragraphs.set(start, {
                    indentLeft: leftCm,
                    indentRight: rightCm,
                    indentFirstLine: firstCm,
                    textAlign: textAlignDisplay,
                    rawAlign: style.textAlign || 'left'
                });
            }
        };

        if (empty) collectParagraph(from);
        else {
            let pos = from;
            while (pos < to) {
                collectParagraph(pos);
                const $pos = state.doc.resolve(pos);
                pos = $pos.end() + 1;
            }
        }

        const infos = Array.from(paragraphs.values());
        const uniform = infos.length > 1 && infos.every(i =>
            i.indentLeft === infos[0].indentLeft &&
            i.indentRight === infos[0].indentRight &&
            i.indentFirstLine === infos[0].indentFirstLine &&
            i.rawAlign === infos[0].rawAlign
        );

        const result = infos.map(info => ({ ...info, isUniform: infos.length === 1 || uniform }));
        setParagraphIndentInfo(infos.length > 0 ? result : []);

        if (infos.length > 0 && (uniform || infos.length === 1)) {
            const first = infos[0];
            setInputLeft(first.indentLeft);
            setInputRight(first.indentRight);
            setInputFirst(first.indentFirstLine.replace('−', '-'));
            setInputAlign(first.rawAlign);
        } else {
            setInputLeft('');
            setInputFirst('');
            setInputRight('');
            setInputAlign('left');
        }
    };

    useEffect(() => {
        if (!containerRef.current) return;

        if (editorRef.current) {
            editorRef.current.destroy();
            editorRef.current = null;
        }

        const config = {
            selector: containerRef.current,
            placeholder: 'Введите текст...',
            pagination: true,
            loadStyles: true,
            disableContextMenu: true,
            editorExtensions: [],
            extensions: [

            ],
            onReady: () => {
                const editor = editorRef.current?.activeEditor;
                if (!editor) return;

                const defaultMarks = [];
                const fontSizeMark = editor.schema.marks.fontSize?.create({ fontSize: DEFAULT_FONT_SIZE });
                const fontFamilyMark = editor.schema.marks.fontFamily?.create({ fontFamily: DEFAULT_FONT_FAMILY });
                if (fontSizeMark) defaultMarks.push(fontSizeMark);
                if (fontFamilyMark) defaultMarks.push(fontFamilyMark);
                editor.view.dispatch(editor.state.tr.setStoredMarks(defaultMarks));

                if (editor.state.doc.content.size <= 2) {
                    editor.commands.setFontSize(DEFAULT_FONT_SIZE);
                    editor.commands.setFontFamily(DEFAULT_FONT_FAMILY);
                }

                editor.focus();
                const { from, to, empty } = editor.state.selection;
                handleSelectionChange(editor, from, to, empty);
                updateParagraphIndentInfo(editor);
            },

            onTransaction: ({ editor: activeEditor, transaction }) => {
                if (!transaction.selectionSet && !transaction.docChanged) return;
                const { from, to, empty } = activeEditor.state.selection;
                handleSelectionChange(activeEditor, from, to, empty);
                updateParagraphIndentInfo(activeEditor);
                updateIndentsAndMargins();
            },
        };

        if (initialData) config.document = initialData;

        const editor = new SuperDoc(config);
        editorRef.current = editor;

        editor.activeEditor?.on('update', () => {
            updateParagraphIndentInfo(editor.activeEditor);
        });

        editor.exportFile = async () => await editor.activeEditor.exportDocx();

        editor.applyFontSize = (size) => {
            editor.focus();
            editorRef.current?.activeEditor.commands.setFontSize(`${size}pt`);
        };

        editor.applyFontFamily = (family) => {
            editor.focus();
            editorRef.current?.activeEditor.commands.setFontFamily(family);
        };
    }, [initialData, editorRef]);

    useImperativeHandle(ref, () => editorRef.current || {}, [editorRef]);

    return (
        <div className='editor-wrapper'>
            <div className="ruler-wrapper">
                <Ruler />
            </div>

            <div
                ref={containerRef}
                className="editor-scroll main-editor-cont"
            />
        </div>
    );
});

SuperDocEditor.displayName = 'SuperDocEditor';

export default SuperDocEditor;