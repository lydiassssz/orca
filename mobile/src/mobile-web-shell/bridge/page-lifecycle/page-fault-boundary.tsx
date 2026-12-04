import { Component, type PropsWithChildren, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useMobileTranslation } from '../../../i18n/use-mobile-translation'
import { feedback, radii, spacing, typography } from '../../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../../theme/themed-styles'

export type PageFaultBoundaryProps = PropsWithChildren<{
  onFault: (error: unknown) => void
}>

type PageFaultBoundaryState = { faulted: boolean }

// Place the boundary above the router to catch unresolved/imported routes. Recovery belongs to the shell: hash-checked disk bytes would fail again on page retry.
// Boundaries cannot catch event-handler or async rejection failures; shell load-state recovery covers those.
export class PageFaultBoundary extends Component<PageFaultBoundaryProps, PageFaultBoundaryState> {
  override state: PageFaultBoundaryState = { faulted: false }
  private fault: unknown = null

  static getDerivedStateFromError(): PageFaultBoundaryState {
    return { faulted: true }
  }

  // Report after React unmounts the failed tree so the interrupted render need not survive it.
  override componentDidCatch(error: unknown): void {
    this.fault = error
    this.props.onFault(error)
  }

  // The shell remounts on the report; until then, or if the report never reached it, the page must not sit blank.
  override render(): ReactNode {
    return this.state.faulted ? (
      <PageFaultPanel onRetry={() => this.props.onFault(this.fault)} />
    ) : (
      this.props.children
    )
  }
}

// Drawn outside every provider; these hooks read process-wide stores, not context.
function PageFaultPanel({ onRetry }: { onRetry: () => void }) {
  const t = useMobileTranslation()
  const styles = useThemedStyles(stylesSheet)
  return (
    <View role="alert" style={styles.panel}>
      <Text style={styles.message}>
        {t('webShell.shellStateScreen.renderProcessGone', 'The workspace stopped responding.')}
      </Text>
      <Text style={styles.hint}>
        {t(
          'webShell.shellStateScreen.pageFaultReopenHint',
          'If this stays, go back and open this computer again.'
        )}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
      >
        <Text style={styles.message}>{t('webShell.shellStateScreen.tryAgain', 'Try again')}</Text>
      </Pressable>
    </View>
  )
}

const stylesSheet = themedStyleSheet((colors) => ({
  panel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.bgBase
  },
  message: {
    color: colors.textPrimary,
    fontSize: typography.bodySize,
    textAlign: 'center'
  },
  hint: {
    color: colors.textSecondary,
    fontSize: typography.metaSize,
    textAlign: 'center'
  },
  retry: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.translucentFill
  },
  pressed: {
    opacity: feedback.pressedOpacity
  }
}))
