import { Bytes } from 'firebase/firestore'

// Two pages with a rectangle. No music or third-party files.
export function testPDF() {
  const marks = '10 20 40 50 re f\n'
  const page = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 300] /Resources << >> /Contents 5 0 R >>'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    page, page, '<< /Length ' + marks.length + ' >>\nstream\n' + marks + 'endstream',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((item, index) => {
    const offset = String(pdf.length).padStart(10, '0')
    pdf += (index + 1) + ' 0 obj\n' + item + '\nendobj\n'
    return offset + ' 00000 n \n'
  })
  const xref = pdf.length
  pdf += 'xref\n0 6\n0000000000 65535 f \n' + offsets.join('')
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF'
  return Bytes.fromUint8Array(new TextEncoder().encode(pdf))
}

export function silence() {
  const data = Buffer.alloc(8044, 128)
  data.write('RIFF')
  data.writeUInt32LE(8036, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(8000, 24)
  data.writeUInt32LE(8000, 28)
  data.writeUInt16LE(1, 32)
  data.writeUInt16LE(8, 34)
  data.write('data', 36)
  data.writeUInt32LE(8000, 40)
  return Bytes.fromUint8Array(data)
}
