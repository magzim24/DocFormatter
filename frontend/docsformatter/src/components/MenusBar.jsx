import React, {useState, useRef} from 'react'
import CustomSelect from './CustomSelect'
import MenusBarButton from './UI/MenusBarButton/MenusBarButton'
import classes from "../styles/MenusBar.module.css"
import FormattingToolsBar from './FormattingToolsBar'
import { useEditor } from '../hooks/SuperDocContext'


export default function MenusBar({document, OnFileLoad}) {
    const fileInputRef = useRef(null);
    const templateInputRef = useRef(null);
    const { editorRef, exportFile } = useEditor();
    const [template, setTemplate] = useState(null);

    const handleDocFileInput = (e) => {
        const file = e.target.files?.[0];
        if (file) OnFileLoad(file);
    };

    const handleExport = async () => {
        await editorRef.current?.export({ 
            isFinalDoc: true 
        });
    };

    const handleTemplateFileInput = (e) => {
        const file = e.target.files?.[0];
        if(!file) return;
        setTemplate(file);
    };

    const handleExportTemplate = () => {
        if (!template) return;

        console.log(template);
        const url = URL.createObjectURL(template);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = template.name; 
        document.body.appendChild(a);
        a.click();
        
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const sendFilesToProcess = async () => {
        if(!document || !template) return;
        const docBlob = await exportFile();

        const formData = new FormData();
        formData.append('document', docBlob, 'document.docx');
        formData.append('template', template, 'template.docx');

        try {
            const response = await fetch('/api/upload-document', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Сервер вернул ${response.status}: ${errorText}`);
            }
            const resultBlob = await response.blob();
            OnFileLoad(resultBlob);
        } catch (error) {
            console.error('Сетевая ошибка:', error);
        }
    }

    const mainDocOperations = [
        {id: 1, title: "Импорт", func: () => fileInputRef.current?.click()},
        {id: 2, title: "Экспорт", func: handleExport},
    ]

    const templateDocOperations = [
        {id: 1, title: "Импорт", func: () => templateInputRef.current?.click()},
        {id: 2, title: "Экспорт", func: handleExportTemplate},
    ]

    return (
        <div className={classes.menu_bar}>
            <span className={classes.tools_select}>
                <CustomSelect options={mainDocOperations} defaultValue={
                    <div>
                        <span>Файл</span>
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept=".docx, .doc, .docm, .dotm, .dot, .dotx"
                            onChange={handleDocFileInput}
                            style={{ display: 'none' }}
                        />
                    </div>
                }/>
            </span>
            <span className={classes.tools_select}>
                <CustomSelect options={templateDocOperations} defaultValue={
                    <div>
                        <span>Шаблоны</span>
                        <input
                            type="file"
                            ref={templateInputRef}
                            accept=".docx, .doc, .docm, .dotm, .dot, .dotx"
                            onChange={handleTemplateFileInput}
                            style={{ display: 'none' }}
                        />
                    </div>
                }/>
            </span>
            <FormattingToolsBar/>
            <MenusBarButton content={<span>Обработать</span>} onClick={sendFilesToProcess}/>
        </div>
    )
}
