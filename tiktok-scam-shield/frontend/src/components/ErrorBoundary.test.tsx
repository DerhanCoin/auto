import { render, screen } from '@testing-library/react'
import { ErrorBoundary } from '../components/ErrorBoundary'

describe('ErrorBoundary', () => {
  it('renders children when there is no error', () => {
    render(
      <ErrorBoundary>
        <div data-testid="child">Hello World</div>
      </ErrorBoundary>,
    )
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })

  it('renders fallback when provided and error occurs', () => {
    const BrokenComponent = () => {
      throw new Error('Test error')
    }

    render(
      <ErrorBoundary fallback={<div data-testid="fallback">Custom fallback</div>}>
        <BrokenComponent />
      </ErrorBoundary>,
    )
    expect(screen.getByTestId('fallback')).toBeInTheDocument()
  })

  it('renders default error UI when no fallback provided', () => {
    const BrokenComponent = () => {
      throw new Error('Test error')
    }

    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    expect(screen.getByText('Test error')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })
})
