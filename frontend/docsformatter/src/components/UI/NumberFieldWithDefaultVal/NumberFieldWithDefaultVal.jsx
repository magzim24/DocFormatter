import React from 'react'
import CustomSelect from '../../CustomSelect'
import classes from "./NumberFieldWithDefaultVal.module.css"
import arrowIcon from "../../../assets/icons/arrow.svg"


export default function NumberFieldWithDefaultVal({options, defaultValue, currentVal}) {
    
    return (
        <div className={classes.field_wrapper}>
            <input placeholder={defaultValue} value={currentVal}/>
            <CustomSelect options={options} defaultValue={<img src={arrowIcon}></img>}></CustomSelect>
        </div>
    )
}
