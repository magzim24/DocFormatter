import React, {useState, useRef, useCallback} from 'react'
import MenusBarButton from './UI/MenusBarButton/MenusBarButton'
import { useClickOutside } from '../hooks/useClickOutside'
import classes from '../styles/FormattingToolsBar.module.css'
import HorizDel from './UI/HrDel/HorizDel'
import pinIcon from "../assets/icons/pin.svg"
import unpinIcon from "../assets/icons/unpin.svg"
import FontSize from './UI/FontSize/FontSize'
import FontFamilySelect from './UI/FontFamily/FontFamily'
import TextAlignTools from './UI/TextAlignTools/TextAlignTools'
import TextStyleTools from './UI/TextStyleTools/TextStyleTools'
import { useEditor } from '../hooks/SuperDocContext'
import LineHeightTools from './UI/LineHeightTools/LineHeightTools'
import TextColorTools from './UI/TextColorTools/TextColorTools'
import TextBackgroundColorTools from './UI/TextBackgroundColorTools/TextBackgroundColorTools'

import IndentMarginTools from './UI/IndentMarginTools/IndentMarginTools'



const defaultSettings = {
    fontSize: '?',
    fontFamily: '?'
}

export default function FormattingToolsBar() {
    const [optsHidden, setOptsHidden] = useState(true)
    const [toolBarPinned, setToolBarPinned] = useState(false)
    const { editorRef, applyFontSize } = useEditor();
    const reverseBool = (value) => value ? false : true

    const menuRef = useRef(null);
    
    useClickOutside(menuRef, useCallback(() => {
        setOptsHidden(true);
    }), !toolBarPinned);

    const reversePinIcon = () =>{
        if(!toolBarPinned) setToolBarPinned(true)
        else setToolBarPinned(false)
    }

    const getToolBarPinIcon = () => {
        return toolBarPinned ? pinIcon : unpinIcon;
    }

    const handleApplyFontSize = (event) => {
        if (event.key !== 'Enter') return;
        
        const value = event.target.value.trim();
        if (!value) return;

        // Это главное — используем правильную команду!
        applyFontSize(value); // передаём чистое число, например "14", а не "14pt"
        event.target.blur(); // опционально — убрать фокус после применения
    };

    const fontSz = [
        {id: 1, title: "10"},
        {id: 2, title: "12"},
        {id: 3, title: "14"},
        {id: 4, title: "16"},
    ];
    const ALL_FONTS = [
        { id: 1, title: "Arial",               family: "Arial, sans-serif" },
        { id: 2, title: "Arial Black",         family: "Arial Black, sans-serif" },
        { id: 3, title: "Calibri",             family: "Calibri, sans-serif" },
        { id: 4, title: "Comic Sans MS",       family: "Comic Sans MS, cursive" },
        { id: 5, title: "Courier New",         family: "Courier New, monospace" },
        { id: 6, title: "Georgia",             family: "Georgia, serif" },
        { id: 7, title: "Helvetica",           family: "Helvetica, sans-serif" },
        { id: 8, title: "Impact",              family: "Impact, sans-serif" },
        { id: 9, title: "Lucida Grande",       family: "Lucida Grande, sans-serif" },
        { id: 10, title: "Roboto",              family: "Roboto, sans-serif" },
        { id: 11, title: "Tahoma",              family: "Tahoma, sans-serif" },
        { id: 12, title: "Times New Roman",     family: "Times New Roman, serif" },
        { id: 13, title: "Trebuchet MS",        family: "Trebuchet MS, sans-serif" },
        { id: 14, title: "Verdana",             family: "Verdana, sans-serif" },
    // Добавляй сколько угодно
    ];

    return (
        <div ref={menuRef}>
            <MenusBarButton content="Инструменты" onClick={
                () => {
                    setOptsHidden(reverseBool(optsHidden))
                    if(optsHidden){
                        document.querySelector(".editor-wrapper").style.marginTop = '185px';
                        document.querySelector(".ruler-wrapper").style.top = '79px';
                    }
                    else{
                        document.querySelector(".editor-wrapper").style.marginTop = '135px';
                        document.querySelector(".ruler-wrapper").style.top = '27px';
                    }
                }
            }/>
            <div hidden={optsHidden} className={classes.text_tools_bar}>
                <div className={classes.tools_wrapper}>
                    <span className={classes.pinicon_btn} onMouseDownCapture={e => {

                e.preventDefault();
                e.stopPropagation();
            }}>
                        <MenusBarButton content={<img className={classes.pinicon_img} src={getToolBarPinIcon()}></img>} onClick={reversePinIcon}></MenusBarButton>
                    </span>
                    <span className={classes.tools_wrapper_item} >
                        <FontFamilySelect options={ALL_FONTS} defaultValue={defaultSettings.fontFamily}/>
                    </span>
                    <span className={classes.tools_wrapper_item}  onKeyDown={handleApplyFontSize}>
                        <FontSize options={fontSz} defaultValue={defaultSettings.fontSize} />
                    </span>
                    <span className={classes.tools_wrapper_item} onMouseDownCapture={e => {

                e.preventDefault();
                e.stopPropagation();
            }}>
                        <TextAlignTools />
                    </span>
                    <span className={classes.tools_wrapper_item} onMouseDownCapture={e => {

                        e.preventDefault();
                        e.stopPropagation();
                    }}>
                        <TextStyleTools />
                    </span>
                    <span>
                        <LineHeightTools/>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <TextColorTools></TextColorTools>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <TextBackgroundColorTools></TextBackgroundColorTools>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <IndentMarginTools></IndentMarginTools>
                    </span>
                </div>
                <HorizDel/>
                
            </div>
        </div>
    )
}
