import React, {useState, useRef, useCallback} from 'react'
import MenusBarButton from './UI/MenusBarButton/MenusBarButton'
import { useClickOutside } from '../hooks/useClickOutside'
import classes from '../styles/FormattingToolsBar.module.css'
import HorizDel from './UI/HrDel/HorizDel'
import pinIcon from "../assets/icons/pin.svg"
import unpinIcon from "../assets/icons/unpin.svg"
import NumberFieldWithDefaultVal from './UI/NumberFieldWithDefaultVal/NumberFieldWithDefaultVal'
import { useEditor } from '../hooks/SuperDocContext'


const defaultSettings = {
    fontSize: '?'
}

export default function FormattingToolsBar() {
    const [optsHidden, setOptsHidden] = useState(true)
    const [toolBarPinned, setToolBarPinned] = useState(false)
    const { currentFontSize, applyFontSize } = useEditor();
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
        if(event.key === 'Enter'){
            const value = event.target.value.trim();
            if (value) applyFontSize(`${value}pt`);
        }
    }

    const setFontSize = (e) => {
        let value = '';
        if (e.target.className.includes("select-item-value-cont")) {
            value = e.target.textContent;
        } else {
            value = e.target.querySelector(".select-item-value-cont")?.textContent;
        }
        if (value) applyFontSize(`${value}pt`);
    };

    const fontSz = [
        {id: 1, title: "10", func: setFontSize},
        {id: 2, title: "12", func: setFontSize},
        {id: 3, title: "14", func: setFontSize},
        {id: 4, title: "16", func: setFontSize},
    ]

    return (
        <div ref={menuRef}>
            <MenusBarButton content="Инструменты" onClick={() => setOptsHidden(reverseBool(optsHidden))}/>
            <div hidden={optsHidden} className={classes.text_tools_bar}>
                <div className={classes.tools_wrapper}>
                    <span className={classes.pinicon_btn}>
                        <MenusBarButton content={<img className={classes.pinicon_img} src={getToolBarPinIcon()}></img>} onClick={reversePinIcon}></MenusBarButton>
                    </span>
                    <span className={classes.tools_wrapper_item}  onKeyDown={handleApplyFontSize}>
                        <NumberFieldWithDefaultVal options={fontSz} defaultValue={defaultSettings.fontSize} currentVal={currentFontSize }></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                    <span className={classes.tools_wrapper_item}>
                        <NumberFieldWithDefaultVal></NumberFieldWithDefaultVal>
                    </span>
                </div>
                <HorizDel/>
            </div>
        </div>
    )
}
