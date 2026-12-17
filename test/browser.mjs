import test from 'brittle'

import b from '../browser.js'

test('alloc', (t) => {
  t.is(b.alloc(42).byteLength, 42)
})

test('alloc with fill', (t) => {
  const buf = b.alloc(5, 0xff)
  t.is(buf.byteLength, 5)
  for (let i = 0; i < 5; i++) t.is(buf[i], 0xff)
})

test('allocUnsafe', (t) => {
  t.is(b.allocUnsafe(42).byteLength, 42)
})

test('allocUnsafeSlow', (t) => {
  t.is(b.allocUnsafeSlow(42).byteLength, 42)
})

test('byteLength', (t) => {
  t.is(b.byteLength('1234ab'), 6)
  t.is(b.byteLength('1234ab', 'utf8'), 6)
  t.is(b.byteLength('1234ab', 'ascii'), 6)
  t.is(b.byteLength('1234ab', 'hex'), 3)
  t.is(b.byteLength('1234ab', 'latin1'), 6)
})

test('compare', (t) => {
  t.is(b.compare(b.from([1, 2, 3]), b.from([1, 2, 3])), 0)
  t.is(b.compare(b.from([1, 3, 2]), b.from([1, 2, 3])), 1)
  t.is(b.compare(b.from([1, 2, 3]), b.from([1, 3, 2])), -1)
  t.is(b.compare(b.from([1, 2, 3, 4]), b.from([1, 2, 3])), 1)
  t.is(b.compare(b.from([1, 2, 3]), b.from([1, 2, 3, 4])), -1)
  t.is(b.compare(b.from([1, 2, 3, 4]), b.from([1, 2, 3, 4])), 0)
  t.is(b.compare(b.from([1, 2, 4, 3]), b.from([1, 2, 3, 4])), 1)
  t.is(b.compare(b.from([1, 2, 3, 4]), b.from([1, 2, 4, 3])), -1)

  t.test('varying lengths', (t) => {
    for (let i = 0; i < 10; i++) {
      t.is(b.compare(b.alloc(i), b.alloc(i)), 0, `length ${i}`)
    }
  })

  t.test('varying alignment', (t) => {
    for (let i = 0; i < 10; i++) {
      t.is(b.compare(b.alloc(i).subarray(i), b.alloc(i).subarray(i)), 0, `offset ${i}`)
    }
  })
})

test('concat', (t) => {
  t.alike(b.concat([b.from([1, 2, 3]), b.from([4, 5, 6])]), b.from([1, 2, 3, 4, 5, 6]))
})

test('concat with length', (t) => {
  t.alike(b.concat([b.from([1, 2, 3]), b.from([4, 5, 6])], 5), b.from([1, 2, 3, 4, 5]))
  t.alike(b.concat([b.from([1, 2, 3]), b.from([4, 5, 6], [7, 8, 9])], 5), b.from([1, 2, 3, 4, 5]))
  t.alike(b.concat([b.from([1, 2, 3]), b.from([4, 5, 6])], 6), b.from([1, 2, 3, 4, 5, 6]))
  t.alike(b.concat([b.from([1, 2, 3]), b.from([4, 5, 6])], 7), b.from([1, 2, 3, 4, 5, 6, 0]))
})

test('copy', (t) => {
  const x = b.from([1, 2, 3])
  const y = b.alloc(3)

  t.is(b.copy(x, y), 3)
  t.alike(y, x)

  t.test('within self', (t) => {
    const x = b.from([1, 2, 3, 0, 0, 0])

    t.is(b.copy(x, x, 3), 3)
    t.alike(x, b.from([1, 2, 3, 1, 2, 3]))
  })
})

test('equals', (t) => {
  t.is(b.equals(b.from([1, 2, 3]), b.from([1, 2, 3])), true)
  t.is(b.equals(b.from([1, 3, 2]), b.from([1, 2, 3])), false)
  t.is(b.equals(b.from([1, 2, 3, 4]), b.from([1, 2, 3])), false)

  t.test('varying lengths', (t) => {
    for (let i = 0; i < 10; i++) {
      t.is(b.equals(b.alloc(i), b.alloc(i)), true, `length ${i}`)
    }
  })

  t.test('varying alignment', (t) => {
    for (let i = 0; i < 10; i++) {
      t.is(b.equals(b.alloc(i).subarray(i), b.alloc(i).subarray(i)), true, `offset ${i}`)
    }
  })
})

test('fill', (t) => {
  t.alike(b.fill(b.alloc(3), 1), b.from([1, 1, 1]))
  t.alike(b.fill(b.alloc(3), 1, 1), b.from([0, 1, 1]))
  t.alike(b.fill(b.alloc(3), 1, 1, 2), b.from([0, 1, 0]))
  t.alike(b.fill(b.alloc(3), 'ab'), b.from([0x61, 0x62, 0x61]))
  t.alike(b.fill(b.alloc(3), 'abcd', 'hex'), b.from([0xab, 0xcd, 0xab]))
  t.alike(b.fill(b.alloc(3), 'abcd', 1, 'hex'), b.from([0, 0xab, 0xcd]))
  t.alike(b.fill(b.alloc(3), 'ab', 1, 2, 'hex'), b.from([0, 0xab, 0]))
})

test('fill with overlapping patterns', (t) => {
  const cases = [
    ['prefix pattern', 0, 10, 0, 2, 1, 9],
    ['pattern after destination', 0, 10, 2, 5, 0, 9],
    ['destination inside pattern', 0, 10, 0, 3, 2, 9],
    ['same view', 0, 10, 0, 10, 1, 10],
    ['nonzero view offsets', 2, 9, 0, 4, 1, 6],
    ['partial pattern', 1, 9, 2, 8, 2, 5],
    ['disjoint views', 0, 6, 7, 10, 0, 6],
    ['adjacent views', 2, 9, 0, 2, 0, 7]
  ]

  for (const create of [Uint8Array.from.bind(Uint8Array), Buffer.from]) {
    for (const [name, start, end, patternStart, patternEnd, offset, fillEnd] of cases) {
      const initial = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      const backing = create(initial)
      const buffer = backing.subarray(start, end)
      const pattern = backing.subarray(patternStart, patternEnd)
      const expected = initial.map((value, i) => {
        if (i < start + offset || i >= start + fillEnd) return value
        return initial[patternStart + ((i - start - offset) % (patternEnd - patternStart))]
      })

      t.is(b.fill(buffer, pattern, offset, fillEnd), buffer, `${name}: returns the destination`)
      t.alike([...backing], expected, `${name}: repeats the original bytes`)
    }
  }
})

test('fill with a separate pattern and empty ranges', (t) => {
  const pattern = b.from([3, 4])
  const buffer = b.from([1, 2, 3, 4, 5, 6])
  t.alike(b.fill(buffer, pattern, 1, 5), b.from([1, 3, 4, 3, 4, 6]))
  t.alike(pattern, b.from([3, 4]))
  t.is(b.fill(buffer, pattern, 3, 3), buffer)
  t.alike(buffer, b.from([1, 3, 4, 3, 4, 6]))
  t.alike(b.fill(buffer, b.alloc(0), 1, 5), b.from([1, 0, 0, 0, 0, 6]))
  t.alike(b.fill(buffer, '', 1, 5), b.from([1, 0, 0, 0, 0, 6]))
})

test(
  'fill with overlapping views of cloned shared storage',
  { skip: typeof SharedArrayBuffer === 'undefined' || typeof structuredClone !== 'function' },
  (t) => {
    const backing = new SharedArrayBuffer(6)
    const buffer = new Uint8Array(backing)
    buffer.set([1, 2, 3, 4, 5, 6])
    const pattern = new Uint8Array(structuredClone(backing), 0, 2)

    t.not(pattern.buffer, buffer.buffer)
    t.is(b.fill(buffer, pattern, 1), buffer)
    t.alike([...buffer], [1, 1, 2, 1, 2, 1])
  }
)

test('indexOf', (t) => {
  t.is(b.indexOf(b.from([1, 2, 3]), 1), 0)
  t.is(b.indexOf(b.from([1, 2, 3]), 2), 1)
  t.is(b.indexOf(b.from([1, 2, 3]), 3), 2)
  t.is(b.indexOf(b.from([1, 2, 3]), 4), -1)

  t.is(b.indexOf(b.from([1, 2, 3]), b.from([1])), 0)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([1, 2])), 0)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([1, 2, 3])), 0)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([2])), 1)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([2, 3])), 1)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([3])), 2)

  t.is(b.indexOf(b.from([1, 2, 3]), b.from([4])), -1)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([1, 3])), -1)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([2, 1])), -1)
  t.is(b.indexOf(b.from([1, 2, 3]), b.from([3, 2, 1])), -1)

  t.is(b.indexOf(b.from([1, 2, 2, 3]), b.from([2])), 1)
})

test('lastIndexOf', (t) => {
  t.is(b.lastIndexOf(b.from([1, 2, 3]), 1), 0)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), 2), 1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), 3), 2)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), 4), -1)

  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([1])), 0)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([1, 2])), 0)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([1, 2, 3])), 0)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([2])), 1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([2, 3])), 1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([3])), 2)

  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([4])), -1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([1, 3])), -1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([2, 1])), -1)
  t.is(b.lastIndexOf(b.from([1, 2, 3]), b.from([3, 2, 1])), -1)

  t.is(b.lastIndexOf(b.from([1, 2, 2, 3]), b.from([2])), 2)
})

test('lastIndexOf with an encoding argument', (t) => {
  const cases = [
    ['abc abc', 'abc', 'utf8', 'utf8', 4],
    ['abc abc', 'abc', 'ascii', 'ascii', 4],
    ['café café', 'café', 'latin1', 'latin1', 5],
    ['東京 東京', '東京', 'utf8', 'utf8', 7],
    ['abc abc', '616263', 'hex', 'utf8', 4],
    ['abc abc', 'YWJj', 'base64', 'utf8', 4],
    ['abc abc', 'abc', 'utf16le', 'utf16le', 8]
  ]

  for (const [text, value, encoding, inputEncoding, expected] of cases) {
    const buffer = b.from(text, inputEncoding)
    t.is(b.lastIndexOf(buffer, value, encoding), expected)
    t.is(b.indexOf(buffer, value, encoding), 0)
  }

  const bytes = b.from('abc abc')
  const storage = new Uint8Array(bytes.byteLength + 4)
  storage.set(bytes, 2)
  const buffer = storage.subarray(2, storage.byteLength - 2)
  t.is(b.lastIndexOf(buffer, 'abc', 'utf8'), 4)
  t.is(b.lastIndexOf(buffer, 'missing', 'utf8'), -1)
  t.is(b.lastIndexOf(buffer, 'abc', 0, 'utf8'), 0)
  t.is(b.lastIndexOf(buffer, 'abc', 3, 'utf8'), 0)
  t.is(b.lastIndexOf(buffer, 'abc', -1, 'utf8'), 4)
  t.is(b.lastIndexOf(new Uint8Array(0), 'abc', 'utf8'), -1)
})

test('swap16', (t) => {
  t.alike(
    b.swap16(b.from([0x1, 0x2, 0x3, 0x4, 0x5, 0x6, 0x7, 0x8])),
    b.from([0x2, 0x1, 0x4, 0x3, 0x6, 0x5, 0x8, 0x7])
  )
})

test('swap32', (t) => {
  t.alike(
    b.swap32(b.from([0x1, 0x2, 0x3, 0x4, 0x5, 0x6, 0x7, 0x8])),
    b.from([0x4, 0x3, 0x2, 0x1, 0x8, 0x7, 0x6, 0x5])
  )
})

test('swap64', (t) => {
  t.alike(
    b.swap64(b.from([0x1, 0x2, 0x3, 0x4, 0x5, 0x6, 0x7, 0x8])),
    b.from([0x8, 0x7, 0x6, 0x5, 0x4, 0x3, 0x2, 0x1])
  )
})

test('toString', (t) => {
  const buffer = b.from([1, 2, 3, 4])

  t.test('ascii', (t) => {
    t.is(b.toString(buffer, 'ascii'), '\x01\x02\x03\x04')
    t.is(b.toString(b.from([0x80, 0x9f]), 'ascii'), '\x00\x1f')
  })

  t.test('base64', (t) => {
    t.is(b.toString(buffer, 'base64'), 'AQIDBA==')
  })

  t.test('hex', (t) => {
    t.is(b.toString(buffer, 'hex'), '01020304')
  })

  t.test('utf8', (t) => {
    t.is(b.toString(buffer), '\x01\x02\x03\x04')
    t.is(b.toString(buffer, 'utf8'), '\x01\x02\x03\x04')
  })

  t.test('utf8 preserves leading byte order marks', (t) => {
    for (const value of ['\ufeff', '\ufeffhello', '\ufeff\ufeffhello']) {
      const buffer = b.from(value)

      t.is(b.toString(buffer), value)
      t.is(b.toString(buffer, 'utf8'), value)
      t.is(b.toString(buffer, 'utf-8'), value)
    }

    const buffer = b.from('x\ufeffhello!')
    t.is(b.toString(buffer, 'utf8', 1, buffer.byteLength - 1), '\ufeffhello')
  })

  t.test('utf16le', (t) => {
    t.is(b.toString(buffer, 'utf16le'), '\u0201\u0403')
  })

  t.test('latin1', (t) => {
    t.is(b.toString(buffer, 'latin1'), '\x01\x02\x03\x04')
    t.is(b.toString(b.from([0xe7]), 'latin1'), 'ç')
  })
})

test('from string', (t) => {
  t.test('ascii', (t) => {
    t.alike(b.from('\x80\x9f', 'ascii'), b.from([0x80, 0x9f]))
  })

  t.test('latin1', (t) => {
    t.alike(b.from('\x80\x9f', 'latin1'), b.from([0x80, 0x9f]))
  })
})

test('write', (t) => {
  t.test('length', (t) => {
    const buffer = b.alloc(15)

    b.write(buffer, 'hello', 5)

    t.alike(buffer, b.from([0, 0, 0, 0, 0, 104, 101, 108, 108, 111, 0, 0, 0, 0, 0]))
  })

  t.test('returns number of bytes written', (t) => {
    t.is(b.write(b.alloc(15), 'hello'), 5)
    t.is(b.write(b.alloc(15), 'hello', 5), 5)
    t.is(b.write(b.alloc(15), 'hello', 5, 3), 3)
    t.is(b.write(b.alloc(15), 'hello', 0, 0), 0)
    t.is(b.write(b.alloc(15), '', 0), 0)
    t.is(b.write(b.alloc(2), 'hello'), 2)
  })

  t.test('offset only', (t) => {
    const buffer = b.alloc(10)

    b.write(buffer, 'abc', 3)

    t.alike(buffer, b.from([0, 0, 0, 0x61, 0x62, 0x63, 0, 0, 0, 0]))
  })

  t.test('offset and length', (t) => {
    const buffer = b.alloc(10)

    b.write(buffer, 'abcdef', 2, 3)

    t.alike(buffer, b.from([0, 0, 0x61, 0x62, 0x63, 0, 0, 0, 0, 0]))
  })

  t.test('encoding only', (t) => {
    const buffer = b.alloc(4)

    b.write(buffer, 'AABB', 'hex')

    t.alike(buffer, b.from([0xaa, 0xbb, 0, 0]))
  })

  t.test('offset and encoding', (t) => {
    const buffer = b.alloc(4)

    b.write(buffer, 'AABB', 1, 'hex')

    t.alike(buffer, b.from([0, 0xaa, 0xbb, 0]))
  })

  t.test('offset, length, encoding', (t) => {
    const buffer = b.alloc(4)

    b.write(buffer, 'AABBCC', 1, 1, 'hex')

    t.alike(buffer, b.from([0, 0xaa, 0, 0]))
  })

  t.test('utf8', (t) => {
    const buffer = b.alloc(6)

    b.write(buffer, '日本')

    t.alike(buffer, b.from([0xe6, 0x97, 0xa5, 0xe6, 0x9c, 0xac]))
  })

  t.test('utf8 truncates at codepoint boundary', (t) => {
    const buffer = b.alloc(6)
    const written = b.write(buffer, '日本', 0, 4)

    t.is(written, 3)
    t.alike(buffer, b.from([0xe6, 0x97, 0xa5, 0, 0, 0]))
  })

  t.test('utf16le', (t) => {
    const buffer = b.alloc(4)

    b.write(buffer, 'AB', 'utf16le')

    t.alike(buffer, b.from([0x41, 0x00, 0x42, 0x00]))
  })

  t.test('ascii', (t) => {
    const buffer = b.alloc(5)

    b.write(buffer, 'hello', 'ascii')

    t.alike(buffer, b.from([0x68, 0x65, 0x6c, 0x6c, 0x6f]))
  })

  t.test('latin1', (t) => {
    const buffer = b.alloc(5)

    b.write(buffer, 'héllo', 'latin1')

    t.alike(buffer, b.from([0x68, 0xe9, 0x6c, 0x6c, 0x6f]))
  })

  t.test('binary alias of latin1', (t) => {
    const buffer = b.alloc(5)

    b.write(buffer, 'héllo', 'binary')

    t.alike(buffer, b.from([0x68, 0xe9, 0x6c, 0x6c, 0x6f]))
  })

  t.test('base64', (t) => {
    const buffer = b.alloc(5)

    b.write(buffer, 'aGVsbG8=', 'base64')

    t.alike(buffer, b.from([0x68, 0x65, 0x6c, 0x6c, 0x6f]))
  })

  t.test('hex returns count for invalid character', (t) => {
    const buffer = b.alloc(5)
    const written = b.write(buffer, 'AAGG', 'hex')

    t.is(written, 1)
    t.alike(buffer, b.from([0xaa, 0, 0, 0, 0]))
  })

  t.test('truncates string longer than buffer', (t) => {
    const buffer = b.alloc(3)
    const written = b.write(buffer, 'hello')

    t.is(written, 3)
    t.alike(buffer, b.from([0x68, 0x65, 0x6c]))
  })

  t.test('truncates string longer than length', (t) => {
    const buffer = b.alloc(10)
    const written = b.write(buffer, 'hello', 0, 3)

    t.is(written, 3)
    t.alike(buffer, b.from([0x68, 0x65, 0x6c, 0, 0, 0, 0, 0, 0, 0]))
  })

  t.test('offset at byteLength', (t) => {
    const buffer = b.alloc(5)
    const written = b.write(buffer, 'hi', 5)

    t.is(written, 0)
    t.alike(buffer, b.alloc(5))
  })

  t.test('length 0', (t) => {
    const buffer = b.alloc(5)
    const written = b.write(buffer, 'hello', 0, 0)

    t.is(written, 0)
    t.alike(buffer, b.alloc(5))
  })

  t.test('empty string', (t) => {
    const buffer = b.alloc(5)
    const written = b.write(buffer, '')

    t.is(written, 0)
    t.alike(buffer, b.alloc(5))
  })

  t.test('subarray', (t) => {
    const buffer = b.alloc(10)
    const sub = buffer.subarray(2, 8)
    const written = b.write(sub, 'hello')

    t.is(written, 5)
    t.alike(buffer, b.from([0, 0, 0x68, 0x65, 0x6c, 0x6c, 0x6f, 0, 0, 0]))
  })
})

test('writeDoubleLE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeDoubleLE(buffer, 123.456)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getFloat64(0, true), 123.456)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(16)
    const updatedOffset = b.writeDoubleLE(buffer, 123.456, 8)

    t.is(updatedOffset, 16)
    t.is(new DataView(buffer.buffer).getFloat64(8, true), 123.456)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(16)
    const sub = buffer.subarray(4)

    b.writeDoubleLE(sub, 123.456)

    t.is(new DataView(buffer.buffer).getFloat64(4, true), 123.456)
  })
})

test('writeFloatLE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeFloatLE(buffer, 123.5)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getFloat32(0, true), 123.5)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeFloatLE(buffer, 123.5, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getFloat32(4, true), 123.5)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeFloatLE(sub, 123.5)

    t.is(new DataView(buffer.buffer).getFloat32(2, true), 123.5)
  })
})

test('writeUInt32LE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeUInt32LE(buffer, 123)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getUint32(0, true), 123)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeUInt32LE(buffer, 123, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getUint32(4, true), 123)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeUInt32LE(sub, 123)

    t.is(new DataView(buffer.buffer).getUint32(2, true), 123)
  })
})

test('writeInt32LE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeInt32LE(buffer, 123)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getInt32(0, true), 123)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeInt32LE(buffer, 123, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getInt32(4, true), 123)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeInt32LE(sub, 123)

    t.is(new DataView(buffer.buffer).getInt32(2, true), 123)
  })
})

test('readDoubleLE', (t) => {
  const expected = 5.447603722011605e-270

  t.test('offset 0', (t) => {
    const buffer = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])

    const actual = b.readDoubleLE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([...new Array(8).fill(0), ...[1, 2, 3, 4, 5, 6, 7, 8]])

    const actual = b.readDoubleLE(buffer, 8)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([...new Array(4).fill(0), ...[1, 2, 3, 4, 5, 6, 7, 8]])
    const sub = buffer.subarray(4)

    const actual = b.readDoubleLE(sub)
    t.is(actual, expected)
  })
})

test('readFloatLE', (t) => {
  const expected = 1.539989614439558e-36

  t.test('offset 0', (t) => {
    const buffer = new Uint8Array([1, 2, 3, 4])

    const actual = b.readFloatLE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 1, 2, 3, 4])

    const actual = b.readFloatLE(buffer, 4)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 1, 2, 3, 4])
    const sub = buffer.subarray(2)

    const actual = b.readFloatLE(sub)
    t.is(actual, expected)
  })
})

test('readUInt32LE', (t) => {
  const expected = '78563412'

  t.test('Offset 0', (t) => {
    const buffer = new Uint8Array([0x12, 0x34, 0x56, 0x78])

    const actual = b.readUInt32LE(buffer).toString(16)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 0x12, 0x34, 0x56, 0x78])

    const actual = b.readUInt32LE(buffer, 4).toString(16)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 0x12, 0x34, 0x56, 0x78])
    const sub = buffer.subarray(2)

    const actual = b.readUInt32LE(sub).toString(16)
    t.is(actual, expected)
  })
})

test('readInt32LE', (t) => {
  const expected = 83886080

  t.test('Offset 0', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 5])

    const actual = b.readInt32LE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 5])

    const actual = b.readInt32LE(buffer, 4)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 0, 5])
    const sub = buffer.subarray(2)

    const actual = b.readInt32LE(sub)
    t.is(actual, expected)
  })
})

test('writeFloatBE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeFloatBE(buffer, 123.5)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getFloat32(0, false), 123.5)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeFloatBE(buffer, 123.5, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getFloat32(4, false), 123.5)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeFloatBE(sub, 123.5)

    t.is(new DataView(buffer.buffer).getFloat32(2, false), 123.5)
  })
})

test('writeUInt32BE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeUInt32BE(buffer, 123)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getUint32(0, false), 123)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeUInt32BE(buffer, 123, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getUint32(4, false), 123)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeUInt32BE(sub, 123)

    t.is(new DataView(buffer.buffer).getUint32(2, false), 123)
  })
})

test('writeInt32BE', (t) => {
  t.test('offset 0', (t) => {
    const buffer = b.alloc(4)
    const updatedOffset = b.writeInt32BE(buffer, 123)

    t.is(updatedOffset, 4)
    t.is(new DataView(buffer.buffer).getInt32(0, false), 123)
  })

  t.test('other offset', (t) => {
    const buffer = b.alloc(8)
    const updatedOffset = b.writeInt32BE(buffer, 123, 4)

    t.is(updatedOffset, 8)
    t.is(new DataView(buffer.buffer).getInt32(4, false), 123)
  })

  t.test('sub-buffer', (t) => {
    const buffer = b.alloc(8)
    const sub = buffer.subarray(2)

    b.writeInt32BE(sub, 123)

    t.is(new DataView(buffer.buffer).getInt32(2, false), 123)
  })
})

test('readDoubleBE', (t) => {
  const expected = 5.447603722011605e-270

  t.test('offset 0', (t) => {
    const buffer = new Uint8Array([8, 7, 6, 5, 4, 3, 2, 1])

    const actual = b.readDoubleBE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([...new Array(8).fill(0), ...[8, 7, 6, 5, 4, 3, 2, 1]])

    const actual = b.readDoubleBE(buffer, 8)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([...new Array(4).fill(0), ...[8, 7, 6, 5, 4, 3, 2, 1]])
    const sub = buffer.subarray(4)

    const actual = b.readDoubleBE(sub)
    t.is(actual, expected)
  })
})

test('readFloatBE', (t) => {
  const expected = 1.539989614439558e-36

  t.test('offset 0', (t) => {
    const buffer = new Uint8Array([4, 3, 2, 1])

    const actual = b.readFloatBE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 4, 3, 2, 1])

    const actual = b.readFloatBE(buffer, 4)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 4, 3, 2, 1])
    const sub = buffer.subarray(2)

    const actual = b.readFloatBE(sub)
    t.is(actual, expected)
  })
})

test('readUInt32BE', (t) => {
  const expected = '78563412'

  t.test('Offset 0', (t) => {
    const buffer = new Uint8Array([0x78, 0x56, 0x34, 0x12])

    const actual = b.readUInt32BE(buffer).toString(16)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 0x78, 0x56, 0x34, 0x12])

    const actual = b.readUInt32BE(buffer, 4).toString(16)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 0x78, 0x56, 0x34, 0x12])
    const sub = buffer.subarray(2)

    const actual = b.readUInt32BE(sub).toString(16)
    t.is(actual, expected)
  })
})

test('readInt32BE', (t) => {
  const expected = 83886080

  t.test('Offset 0', (t) => {
    const buffer = new Uint8Array([5, 0, 0, 0])

    const actual = b.readInt32BE(buffer)
    t.is(actual, expected)
  })

  t.test('other offset', (t) => {
    const buffer = new Uint8Array([0, 0, 0, 0, 5, 0, 0, 0])

    const actual = b.readInt32BE(buffer, 4)
    t.is(actual, expected)
  })

  t.test('sub-buffer', (t) => {
    const buffer = new Uint8Array([0, 0, 5, 0, 0, 0])
    const sub = buffer.subarray(2)

    const actual = b.readInt32BE(sub)
    t.is(actual, expected)
  })
})

test('toHex', (t) => {
  const buffer = new Uint8Array([0x00, 0x12, 0xab, 0xff])

  t.is(b.toHex(buffer), '0012abff')
  t.is(b.toHex(buffer, 1), '12abff')
  t.is(b.toHex(buffer, 1, 3), '12ab')
  t.is(b.toHex(buffer, 0, 0), '')
  t.is(b.toHex(new Uint8Array(0)), '')
  t.is(b.toHex(buffer), b.toString(buffer, 'hex'))
})
