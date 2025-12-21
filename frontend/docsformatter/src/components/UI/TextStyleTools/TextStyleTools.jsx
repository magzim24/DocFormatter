// src/components/UI/TextStyleTools/TextStyleTools.jsx
import React, { useEffect, useState } from 'react';
import { useEditor } from '../../../hooks/SuperDocContext';
import classes from './TextStyleTools.module.css';

import boldIcon from "../../../assets/icons/text-bolder.svg";
import italicIcon from "../../../assets/icons/text-italic.svg";
import underlineIcon from "../../../assets/icons/text-underline.svg";

const styleOptions = [
    { style: 'bold', title: 'Жирный', icon: boldIcon },
    { style: 'italic', title: 'Курсив', icon: italicIcon },
    { style: 'underline', title: 'Подчёркивание', icon: underlineIcon },
];

export default function TextStyleTools() {
    const { editorRef } = useEditor();

    // active | inactive | mixed
    const [styleState, setStyleState] = useState({
        bold: 'inactive',
        italic: 'inactive',
        underline: 'inactive',
    });

    useEffect(() => {
        const editor = editorRef.current?.activeEditor;
        if (!editor?.view) return;

        const update = () => {
            const { state } = editor.view;
            const { selection } = state;

            const result = {
                bold: { has: false, missing: false },
                italic: { has: false, missing: false },
                underline: { has: false, missing: false },
            };

            // ===== CURSOR (no selection) =====
            if (selection.empty) {
                const marks =
                    state.storedMarks ||
                    selection.$from.marks();

                styleOptions.forEach(({ style }) => {
                    const hasMark = marks.some(
                        m => m.type.name === style
                    );
                    result[style].has = hasMark;
                    result[style].missing = !hasMark;
                });
            }

            // ===== SELECTION =====
            else {
                state.doc.nodesBetween(selection.from, selection.to, (node) => {
                    if (!node.isText) return;

                    styleOptions.forEach(({ style }) => {
                        const hasMark = node.marks.some(
                            m => m.type.name === style
                        );

                        if (hasMark) result[style].has = true;
                        else result[style].missing = true;
                    });
                });
            }

            const nextState = {};
            Object.keys(result).forEach(style => {
                if (result[style].has && !result[style].missing) {
                    nextState[style] = 'active';
                } else if (!result[style].has && result[style].missing) {
                    nextState[style] = 'inactive';
                } else {
                    nextState[style] = 'mixed';
                }
            });

            setStyleState(nextState);
        };

        update();
        editor.on('selectionUpdate', update);
        editor.on('transaction', update);

        return () => {
            editor.off('selectionUpdate', update);
            editor.off('transaction', update);
        };
    }, [editorRef.current?.activeEditor]);

    const toggleStyle = (style) => {
        const editor = editorRef.current?.activeEditor;
        if (!editor) return;

        const map = {
            bold: () => editor.commands.toggleBold(),
            italic: () => editor.commands.toggleItalic(),
            underline: () => editor.commands.toggleUnderline(),
        };

        map[style]?.();
        editor.focus();
    };

    return (
        <div className={classes.style_tools_wrapper}>
            {styleOptions.map(opt => (
                <button
                    key={opt.style}
                    title={opt.title}
                    className={`
                        ${classes.style_btn}
                        ${styleState[opt.style] === 'active' ? classes.active : ''}
                        ${styleState[opt.style] === 'mixed' ? classes.mixed : ''}
                    `}
                    onClick={() => toggleStyle(opt.style)}
                >
                    <img
                        src={opt.icon}
                        alt={opt.title}
                        className={classes.style_icon}
                    />
                </button>
            ))}
        </div>
    );
}
