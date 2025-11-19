import React from 'react'
import classes from './MenusBarButton.module.css'

export default function MenusBarButton({content, onClick}) {
    return (
        <button className={classes.menubar_btn} onClick={onClick}>{content}</button>
    )
}
