import React, { useRef } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import type { Editor as TinyMCEEditorType } from 'tinymce';

interface TinyMCEEditorProps {
  value?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
  height?: number;
  disabled?: boolean;
}

export default function TinyMCEEditor({
  value = '',
  onChange,
  placeholder = '',
  height = 300,
  disabled = false,
}: TinyMCEEditorProps) {
  const editorRef = useRef<TinyMCEEditorType | null>(null);

  return (
    <Editor
      apiKey="uonw6dqhoo0turcja9e0jvh7m5htm4tvel0fy9uzbp2z9y86" // Dùng bản mở, không cần API key
      onInit={(evt, editor) => editorRef.current = editor}
      value={value}
      disabled={disabled}
      onEditorChange={(content) => {
        onChange?.(content);
      }}
      init={{
        height,
        menubar: false,
        plugins: [
          'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
          'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
          'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount'
        ],
        toolbar: 'undo redo | blocks | ' +
          'bold italic forecolor | alignleft aligncenter ' +
          'alignright alignjustify | bullist numlist outdent indent | ' +
          'removeformat | help',
        content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
        placeholder,
        language: 'vi_VN',
        branding: false,
        promotion: false,
      }}
    />
  );
}
