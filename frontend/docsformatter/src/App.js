import React, {useState} from 'react'
import "./styles/App.css"
import DocumentEditor from "./components/DocumentEditor"
import { EditorProvider } from './hooks/SuperDocContext'
import Header  from './components/Header';

export default function App() {
    const [documentFile, setDocumentFile] = useState(null);
    return (
        <EditorProvider>
            <Header document={documentFile} setDocumentFile={setDocumentFile}></Header>
            <DocumentEditor initialData={documentFile}/>
            
        </EditorProvider>
        
    )
}
