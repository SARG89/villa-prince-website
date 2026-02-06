import React from 'react';

/**
 * MINIMAL TEST APP
 * 
 * This is a simple test to verify if Figma Make can publish ANYTHING.
 * 
 * TO TEST:
 * 1. Temporarily rename /App.tsx to /App.tsx.backup
 * 2. Rename this file to /App.tsx
 * 3. Try to publish
 * 
 * IF THIS PUBLISHES:
 * - The issue is with the main Villa Prince app code
 * - We need to debug the main app
 * 
 * IF THIS ALSO FAILS:
 * - The issue is with Figma Make platform or your account
 * - Contact Figma support
 */

export default function App() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: 'system-ui, sans-serif',
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '20px',
        padding: '60px 40px',
        maxWidth: '600px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        textAlign: 'center'
      }}>
        <h1 style={{
          fontSize: '48px',
          marginBottom: '20px',
          color: '#667eea'
        }}>
          ✅ IT WORKS!
        </h1>
        
        <p style={{
          fontSize: '20px',
          color: '#555',
          marginBottom: '30px'
        }}>
          This minimal test app published successfully!
        </p>
        
        <div style={{
          background: '#f8f9fa',
          padding: '20px',
          borderRadius: '10px',
          marginBottom: '30px'
        }}>
          <p style={{
            fontSize: '16px',
            color: '#333',
            margin: '0 0 10px 0'
          }}>
            <strong>What this means:</strong>
          </p>
          <p style={{
            fontSize: '14px',
            color: '#666',
            margin: 0
          }}>
            Figma Make CAN publish apps. The issue is likely with the main Villa Prince code complexity or size.
          </p>
        </div>
        
        <div style={{
          background: '#e3f2fd',
          padding: '20px',
          borderRadius: '10px',
          border: '2px solid #2196f3'
        }}>
          <p style={{
            fontSize: '14px',
            color: '#1976d2',
            margin: 0
          }}>
            <strong>Next Steps:</strong><br />
            1. Restore the original /App.tsx<br />
            2. Let me know this test published successfully<br />
            3. I'll help optimize the main app
          </p>
        </div>
        
        <button
          onClick={() => alert('Button works! React is functioning correctly.')}
          style={{
            marginTop: '30px',
            padding: '15px 40px',
            fontSize: '18px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Test Button
        </button>
      </div>
      
      <p style={{
        marginTop: '30px',
        color: 'white',
        fontSize: '14px'
      }}>
        Minimal Test App • Figma Make Diagnostic
      </p>
    </div>
  );
}
