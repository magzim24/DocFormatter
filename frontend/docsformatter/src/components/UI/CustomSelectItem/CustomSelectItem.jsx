import React from 'react'
import classes from './CustomSelectItem.module.css'

export default function CustomSelectItem({id, title, imageName}) {
    return (
        <div key={id} className={classes.custom_select_item}>
            <div className={classes.custom_select_item_content}>
                <span className='select-item-value-cont'>{title}</span>
                <img src={imageName} alt="" />
            </div>
        </div>
    )
}
