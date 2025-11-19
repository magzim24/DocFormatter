import React, { useState, useRef  } from 'react'
import CustomSelectItem from './UI/CustomSelectItem/CustomSelectItem'
import classes from '../styles/CustomSelect.module.css'
import { useClickOutside } from '../hooks/useClickOutside';
import MenusBarButton from './UI/MenusBarButton/MenusBarButton';

export default function CustomSelect({options, defaultValue}) {
    
    const [optsHidden, setOptsHidden] = useState(true)
    const reverseBool = (value) => value ? false : true

    const menuRef = useRef(null);

    useClickOutside(menuRef, () => {
        setOptsHidden(true);
    });

    return (
        <div className={classes.custom_select} ref={menuRef}>
            <MenusBarButton content={defaultValue} onClick={() => setOptsHidden(reverseBool(optsHidden))}/>
            <div className={classes.select_options} hidden={optsHidden}>
                {options?.map(item => 
                    <div className={classes.select_option} onClick={item.func}>
                        <CustomSelectItem key={item.id} id={item.id} title={item.title} imageName="savefile.svg"/>
                    </div>
                )}
            </div>
        </div>
    )
}
