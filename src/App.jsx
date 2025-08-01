import React, { useState } from 'react';
import axios from 'axios';
import { Container, Row, Col, Form, Button, Card, Modal } from 'react-bootstrap';
import { Tabs, Tab } from 'react-bootstrap';

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function App() {
  const [layout, setLayout] = useState({
    schoolName: '',
    subject: '',
    className: '',
    examTime: '',
    instructions: '',
    logoURL: '',
    footerNote: '',
  });

  const [manualQuestions, setManualQuestions] = useState([]);

  const [extractedText, setExtractedText] = useState('');

  const [aiPrompt, setAiPrompt] = useState('');
  const [questionType, setQuestionType] = useState('MCQ');
  const [questionCount, setQuestionCount] = useState(5);

  const [generatedQuestions, setGeneratedQuestions] = useState([]);

  const [loading, setLoading] = useState(false);

  function handleLayoutChange(e) {
    const { name, value } = e.target;
    setLayout(prev => ({ ...prev, [name]: value }));
  }

  function handleManualQuestionChange(index, field, value) {
    const updated = [...manualQuestions];
    if (field === 'options') {
      updated[index].options = value;
    } else {
      updated[index][field] = value;
    }
    setManualQuestions(updated);
  }

  // Add manual question
  function addManualQuestion() {
    setManualQuestions([...manualQuestions, { type: 'MCQ', question: '', options: ['', '', '', ''], answer: '' }]);
  }

  function removeManualQuestion(index) {
    if (manualQuestions.length === 1) return;
    const updated = manualQuestions.filter((_, i) => i !== index);
    setManualQuestions(updated);
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);

    setLoading(true);
    try {
      const res = await axios.post('https://ai-question-maker-server.onrender.com/api/upload-file', formData);
      setExtractedText(res.data.extractedText);
    } catch (err) {
      alert('Error uploading file');
    }
    setLoading(false);
  }

  async function generateAIQuestions() {
    if (!extractedText) {
      alert('Upload and extract text first');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('https://ai-question-maker-server.onrender.com/api/generate-questions', {
        extractedText,
        prompt: aiPrompt || 'Generate questions based on the content',
        questionType,
        questionCount,
      });
      console.log('Generated questions:', res.data.questions);

      setGeneratedQuestions(res.data.questions);
    } catch (err) {
      alert('Error generating questions');
    }
    setLoading(false);
  }

  const allQuestions = [...manualQuestions, ...generatedQuestions];

  function exportPDF() {
    const doc = new jsPDF();
    doc.setFontSize(14);
    let y = 20;

    if (layout.logoURL) {
      doc.addImage(layout.logoURL, 'PNG', 15, 10, 30, 20);
    }
    doc.text(layout.schoolName || 'Institute Name', 50, 20);
    doc.text(`Subject: ${layout.subject}`, 50, 30);
    doc.text(`Class: ${layout.className}`, 50, 40);
    doc.text(`Exam Time: ${layout.examTime}`, 50, 50);
    doc.text('Instructions:', 15, 60);
    doc.text(layout.instructions || 'No instructions provided.', 15, 70);

    y = 80;
    allQuestions.forEach((q, i) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(`${i + 1}. ${q.question}`, 15, y);
      y += 10;

      if (q.type === 'MCQ' && q.options) {
        q.options.forEach((opt, idx) => {
          doc.text(`   ${String.fromCharCode(65 + idx)}. ${opt}`, 20, y);
          y += 10;
        });
      }

      y += 5;
    });

    if (layout.footerNote) {
      doc.text(layout.footerNote, 15, 290);
    }

    doc.save('question-paper.pdf');
  }

  async function exportImage() {
    const element = document.getElementById('question-paper');
    const canvas = await html2canvas(element);
    const data = canvas.toDataURL('image/png');

    const link = document.createElement('a');
    link.href = data;
    link.download = 'question-paper.png';
    link.click();
  }

  return (
    <Container className="my-5">
      <Card className="p-4 shadow">
        <h2 className="text-center mb-4 text-primary">🎓 AI Question Maker</h2>

        <Tabs defaultActiveKey="layout" id="question-maker-tabs" className="mb-4" fill>
          {/* Layout Tab */}
          <Tab eventKey="layout" title="📝 Layout Design">
            <Form className="mt-3">
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Label>Institute/School Name</Form.Label>
                  <Form.Control name="schoolName" value={layout.schoolName} onChange={handleLayoutChange} />
                </Col>
                <Col md={6}>
                  <Form.Label>Subject</Form.Label>
                  <Form.Control name="subject" value={layout.subject} onChange={handleLayoutChange} />
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={4}>
                  <Form.Label>Class</Form.Label>
                  <Form.Control name="className" value={layout.className} onChange={handleLayoutChange} />
                </Col>
                <Col md={4}>
                  <Form.Label>Exam Time</Form.Label>
                  <Form.Control name="examTime" value={layout.examTime} onChange={handleLayoutChange} />
                </Col>
                <Col md={4}>
                  <Form.Label>Logo URL</Form.Label>
                  <Form.Control name="logoURL" value={layout.logoURL} onChange={handleLayoutChange} />
                </Col>
              </Row>
              <Form.Group className="mb-3">
                <Form.Label>Instructions</Form.Label>
                <Form.Control as="textarea" rows={2} name="instructions" value={layout.instructions} onChange={handleLayoutChange} />
              </Form.Group>
              <Form.Group>
                <Form.Label>Footer Note</Form.Label>
                <Form.Control name="footerNote" value={layout.footerNote} onChange={handleLayoutChange} />
              </Form.Group>
            </Form>
          </Tab>

          {/* Manual Questions Tab */}
          <Tab eventKey="manual" title="✍️ Manual Questions">
            <div className="mt-3">
              {manualQuestions.map((q, idx) => (
                <Card key={idx} className="mb-3 p-3 bg-light border-0">
                  <Row className="align-items-center mb-2">
                    <Col md={2}>
                      <Form.Select value={q.type} onChange={(e) => handleManualQuestionChange(idx, 'type', e.target.value)}>
                        <option value="MCQ">MCQ</option>
                        <option value="Short">Short</option>
                        <option value="Broad">Broad</option>
                      </Form.Select>
                    </Col>
                    <Col md={8}>
                      <Form.Control
                        placeholder="Enter question"
                        value={q.question}
                        onChange={(e) => handleManualQuestionChange(idx, 'question', e.target.value)}
                      />
                    </Col>
                    <Col md={2}>
                      <Button variant="outline-danger" onClick={() => removeManualQuestion(idx)} size="sm">Remove</Button>
                    </Col>
                  </Row>
                  {q.type === 'MCQ' && (
                    <>
                      {[0, 1, 2, 3].map((optIdx) => (
                        <Form.Control
                          key={optIdx}
                          className="mb-2"
                          placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                          value={q.options[optIdx]}
                          onChange={(e) => {
                            const newOptions = [...q.options];
                            newOptions[optIdx] = e.target.value;
                            handleManualQuestionChange(idx, 'options', newOptions);
                          }}
                        />
                      ))}
                      <Form.Control
                        placeholder="Correct answer (A/B/C/D)"
                        value={q.answer}
                        onChange={(e) => handleManualQuestionChange(idx, 'answer', e.target.value)}
                      />
                    </>
                  )}
                </Card>
              ))}
              <Button variant="success" onClick={addManualQuestion}>➕ Add Question</Button>
            </div>
          </Tab>

          {/* AI Questions Tab */}
          <Tab eventKey="ai" title="🤖 AI Questions">
            <div className="mt-3">
              <Form.Group className="mb-3">
                <Form.Label>Upload Lesson (PDF/Image)</Form.Label>
                <Form.Control type="file" accept=".pdf,image/*" onChange={handleFileUpload} />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Extracted Text</Form.Label>
                <Form.Control as="textarea" rows={4} value={extractedText} readOnly />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Custom AI Prompt (optional)</Form.Label>
                <Form.Control as="textarea" rows={2} value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} />
              </Form.Group>
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Label>Question Type</Form.Label>
                  <Form.Select value={questionType} onChange={e => setQuestionType(e.target.value)}>
                    <option value="MCQ">MCQ</option>
                    <option value="Short">Short</option>
                    <option value="Broad">Broad</option>
                  </Form.Select>
                </Col>
                <Col md={6}>
                  <Form.Label>Number of Questions</Form.Label>
                  <Form.Control type="number" min={1} max={20} value={questionCount} onChange={e => setQuestionCount(e.target.value)} />
                </Col>
              </Row>
              <Button onClick={generateAIQuestions} disabled={loading}>
                {loading ? 'Generating...' : '⚡ Generate Questions'}
              </Button>
            </div>
          </Tab>

          {/* Preview Tab */}
          <Tab eventKey="preview" title="📄 Preview & Export">
            <div className="mt-3" id="question-paper">
              <h3 className="text-center">{layout.schoolName || 'Your School Name'}</h3>
              <p className="text-center text-muted mb-2">
                Subject: {layout.subject} | Class: {layout.className} | Time: {layout.examTime}
              </p>
              <hr />
              <p><strong>Instructions:</strong> {layout.instructions || 'No instructions provided.'}</p>
              <hr />
              {allQuestions.length === 0 ? (
                <p className="text-muted text-center">No questions added yet.</p>
              ) : (
                <ol>
                  {allQuestions.map((q, i) =>
                    q.question?.trim() ? (
                      <li key={i} className="mb-3">
                        <p>{q.question}</p>
                        {q.type === 'MCQ' && q.options?.length > 0 && (
                          <ul className="ps-4" style={{ listStyleType: 'upper-alpha' }}>
                            {q.options.map((opt, idx) => <li key={idx}>{opt}</li>)}
                          </ul>
                        )}
                        {(q.type === 'Short' || q.type === 'Broad') && q.answer && (
                          <p><strong>Answer:</strong> {q.answer}</p>
                        )}
                      </li>
                    ) : null
                  )}
                </ol>
              )}
              {layout.footerNote && (
                <>
                  <hr />
                  <p className="text-muted text-center">{layout.footerNote}</p>
                </>
              )}
            </div>

            <div className="d-flex justify-content-center gap-3 mt-4">
              <Button variant="primary" onClick={exportPDF}>📄 Export PDF</Button>
              <Button variant="secondary" onClick={exportImage}>🖼️ Export PNG</Button>
            </div>
          </Tab>
        </Tabs>
      </Card>
    </Container>
  );

}
