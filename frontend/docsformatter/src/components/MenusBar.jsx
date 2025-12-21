import React, {useState, useRef} from 'react'
import CustomSelect from './CustomSelect'
import MenusBarButton from './UI/MenusBarButton/MenusBarButton'
import classes from "../styles/MenusBar.module.css"
import FormattingToolsBar from './FormattingToolsBar'
import FileTag from './UI/FileTag/FileTag'
import AuthTools from './UI/AuthTools/AuthTools'
import { useEditor } from '../hooks/SuperDocContext'


export default function MenusBar({documentFile, OnFileLoad}) {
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

        const url = URL.createObjectURL(template);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = template.name; 
        document.body.appendChild(a);
        a.click();
        
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // В MenusBar.jsx — функция sendFilesToProcess
    const sendFilesToProcess = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Авторизуйтесь для обработки');
            return;
        }

        // Переименовали: document → docFile (или currentDocument)
        if (!documentFile) {
            alert('Загрузите документ');
            return;
        }

        const formData = new FormData();
        formData.append('document', documentFile);
        if (template) {
            formData.append('template', template);
        }

        try {
            const response = await fetch('http://127.0.0.1:8000/api/upload-document', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
            });

            if (!response.ok) {
            const errorText = await response.text();
            alert(`Ошибка: ${errorText}`);
            return;
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);

            // Теперь используем настоящий document (браузерный)
            const a = document.createElement('a');
            a.href = url;
            a.download = `processed_${documentFile.name}`; // имя файла
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            window.URL.revokeObjectURL(url);

            alert('Документ успешно обработан и скачан!');
        } catch (err) {
            console.error(err);
            alert('Ошибка связи с сервером');
        }
    };

    const mainDocOperations = [
        {id: 1, title: "Импорт", func: () => fileInputRef.current?.click()},
        {id: 2, title: "Экспорт", func: handleExport},
    ]

    const templateDocOperations = [
        {id: 1, title: "Импорт", func: () => templateInputRef.current?.click()},
        {id: 2, title: "Экспорт", func: handleExportTemplate},
    ]

    const handleCloseFile = () => {
        OnFileLoad(null);
    };

    const handleCloseTemplate = () => {
        setTemplate(null);
    };

    return (
        <div className={classes.menu_bar} >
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
            <MenusBarButton content={<span>Обработать</span>} onClick={sendFilesToProcess} />
            {documentFile && (
                <FileTag fileName={documentFile.name} onClose={handleCloseFile} />
            )}

            {template && (
                <FileTag fileName={template.name} onClose={handleCloseTemplate} />
            )}
            {/* AuthTools с краю справа — с классом для правого выравнивания */}
            <div className={classes.auth_wrapper}>
                <AuthTools />
            </div>
        </div>
    )
}
