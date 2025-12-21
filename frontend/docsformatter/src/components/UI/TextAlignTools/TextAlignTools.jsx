// src/components/UI/TextAlignTools/TextAlignTools.jsx
import React, { useState, useEffect } from 'react';
import { useEditor } from '../../../hooks/SuperDocContext';
import classes from './TextAlignTools.module.css';

import alignLeftIcon from "../../../assets/icons/text-align-left.svg";
import alignCenterIcon from "../../../assets/icons/text-align-center.svg";
import alignRightIcon from "../../../assets/icons/text-align-right.svg";
import alignJustifyIcon from "../../../assets/icons/text-align-justify.svg";

const alignOptions = [
    { value: 'left',    title: 'По левому краю',   icon: alignLeftIcon },
    { value: 'center',  title: 'По центру',        icon: alignCenterIcon },
    { value: 'right',   title: 'По правому краю',  icon: alignRightIcon },
    { value: 'justify', title: 'По ширине',        icon: alignJustifyIcon },
];

export default function TextAlignTools() {
    const { editorRef } = useEditor();
    const [currentAlign, setCurrentAlign] = useState('left');

    useEffect(() => {
        const editor = editorRef.current?.activeEditor;
        if (!editor) return;

        let cleanup = () => {};

        const init = () => {
            if (!editor.view) return;

            const update = () => {
                if (!editor.view || !editor.view.state) {
                    setCurrentAlign('left');
                    return;
                }

                const { state } = editor.view;
                const { from, to, empty } = state.selection;

                let firstAlign = null;
                let isUniform = true;

                const getAlign = (pos) => {
                    const domAtPos = editor.view.domAtPos(pos);
                    let el = domAtPos.node.nodeType === Node.ELEMENT_NODE ? domAtPos.node : domAtPos.node.parentElement;

                    while (el && !['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'DIV'].includes(el.tagName)) {
                        el = el.parentElement;
                    }

                    if (!el) return 'left';

                    const style = window.getComputedStyle(el);
                    return style.textAlign || 'left';
                };

                if (empty) {
                    setCurrentAlign(getAlign(from));
                    return;
                }

                let pos = from;
                while (pos < to) {
                    const align = getAlign(pos);
                    if (firstAlign === null) firstAlign = align;
                    else if (align !== firstAlign) isUniform = false;

                    const $pos = state.doc.resolve(pos);
                    pos = $pos.end() + 1;
                }

                setCurrentAlign(isUniform ? firstAlign : null);
            };

            update();

            const handleUpdate = () => update();
            editor.on('transaction', handleUpdate);
            editor.on('selectionUpdate', handleUpdate);

            cleanup = () => {
                editor.off('transaction', handleUpdate);
                editor.off('selectionUpdate', handleUpdate);
            };
        };

        // Ждём появления view
        if (editor.view) {
            init();
        } else {
            const interval = setInterval(() => {
                if (editor.view) {
                    clearInterval(interval);
                    init();
                }
            }, 50);
            cleanup = () => clearInterval(interval);
        }

        return cleanup;
    }, [editorRef.current?.activeEditor]);

    const handleAlign = (align) => {
        const editor = editorRef.current?.activeEditor;
        if (!editor || !editor.commands.setTextAlign) return;

        editor.commands.setTextAlign(align);
        editor.focus();
    };

    return (
        <div className={classes.align_tools_wrapper}>
            {alignOptions.map((opt) => (
                <button
                    key={opt.value}
                    title={opt.title}
                    className={`${classes.align_btn} ${currentAlign === opt.value ? classes.active : ''}`}
                    onClick={() => handleAlign(opt.value)}
                >
                    <img src={opt.icon} alt={opt.title} className={classes.align_icon} />
                </button>
            ))}
        </div>
    );
}