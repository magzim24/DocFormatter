import TitleServiceBar from './TitleServiceBar'
import HorizDel from './UI/HrDel/HorizDel'
import MenusBar from './MenusBar'
import FileMenu from './CustomSelect'
import classes from '../styles/Header.module.css'

export default function Header({document, setDocumentFile}){
    return (
        <div className={classes.header_cont}>
            {/* <TitleServiceBar className={classes.titleBar} title="Редактор"/> */}
            {/* <HorizDel/> */}
            <MenusBar documentFile={document} OnFileLoad={setDocumentFile}/>            
            <HorizDel/>
        </div>  
    )
}
