package dev.anilbeesetti.nextplayer.navigation

import android.os.Build
import android.view.RoundedCorner
import androidx.annotation.StringRes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterExitState
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.Transition
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.AbsoluteRoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.FloatingToolbarDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.WideNavigationRail
import androidx.compose.material3.WideNavigationRailDefaults
import androidx.compose.material3.WideNavigationRailItem
import androidx.compose.material3.WideNavigationRailValue
import androidx.compose.material3.rememberWideNavigationRailState
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.runtime.toMutableStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.EmojiSupportMatch
import androidx.compose.ui.text.PlatformParagraphStyle
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.runtime.NavEntryDecorator
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.rememberDecoratedNavEntries
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.scene.Scene
import androidx.navigation3.ui.LocalNavAnimatedContentScope
import dev.anilbeesetti.nextplayer.core.common.extensions.isTelevision
import dev.anilbeesetti.nextplayer.core.ui.R
import dev.anilbeesetti.nextplayer.core.ui.components.TopLevelFabKey
import dev.anilbeesetti.nextplayer.core.ui.components.TopLevelFabState
import dev.anilbeesetti.nextplayer.core.ui.components.thenIf
import dev.anilbeesetti.nextplayer.core.ui.components.tvFocusRing
import dev.anilbeesetti.nextplayer.core.ui.designsystem.NextIcons
import dev.anilbeesetti.nextplayer.feature.more.navigation.MoreRoute
import dev.anilbeesetti.nextplayer.feature.network.navigation.NetworkRoute
import dev.anilbeesetti.nextplayer.feature.playlist.navigation.PlaylistListRoute
import dev.anilbeesetti.nextplayer.feature.videopicker.navigation.MediaPickerRoute
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.roundToInt

/**
 * Top-level destinations shown in the bottom bar / nav rail. The first entry is the start (exit)
 * destination — pressing back from any other tab returns here before leaving the app.
 */
enum class TopLevelDestination(
    val route: NavKey,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    @StringRes val labelRes: Int,
    val fabKey: String? = null,
) {
    MEDIA(
        MediaPickerRoute(),
        NextIcons.Home,
        NextIcons.HomeOutline,
        R.string.home,
        TopLevelFabKey.MEDIA,
    ),
    PLAYLISTS(
        PlaylistListRoute,
        NextIcons.Playlist,
        NextIcons.PlaylistOutline,
        R.string.playlists,
        TopLevelFabKey.PLAYLISTS,
    ),
    NETWORK(
        NetworkRoute,
        NextIcons.Network,
        NextIcons.NetworkOutline,
        R.string.network,
        TopLevelFabKey.NETWORK,
    ),
    MORE(
        MoreRoute,
        NextIcons.More,
        NextIcons.MoreOutline,
        R.string.more,
        TopLevelFabKey.MORE,
    ),
}

@Composable
fun rememberTopLevelNavState(): TopLevelNavState {
    val destinations = TopLevelDestination.entries
    // Each tab keeps its own back stack; rememberNavBackStack persists it across config change and
    // process death.
    val backStacks = destinations.associate { dest ->
        val backStack = rememberNavBackStack(dest.route)
        backStack.ensureRoot(dest.route)
        dest.route to backStack
    }
    val selectedIndex = rememberSaveable { mutableIntStateOf(value = 0) }
    return remember(
        backStacks,
        selectedIndex,
    ) {
        TopLevelNavState(
            destinations = destinations,
            backStacks = backStacks,
            selectedIndexState = selectedIndex,
        )
    }
}

/**
 * Holds the per-tab back stacks and the currently selected tab, and flattens them into the single
 * list of entries that [androidx.navigation3.ui.NavDisplay] renders.
 *
 * The start tab's stack is always kept at the base, so a non-start tab is displayed *on top* of it;
 * this makes back navigation from a secondary tab fall through to the start tab.
 */
@Stable
class TopLevelNavState(
    val destinations: List<TopLevelDestination>,
    val backStacks: Map<NavKey, NavBackStack<NavKey>>,
    private val selectedIndexState: MutableIntState,
) {
    var selectedIndex by selectedIndexState
        private set

    private val startRoute: NavKey get() = destinations.first().route

    val topLevelRoute: NavKey get() = destinations[selectedIndex].route

    /** The back stack of the currently selected tab — navigation targets are added here. */
    val currentStack: NavBackStack<NavKey> get() = backStacks.getValue(key = topLevelRoute)

    private val stacksInUse: List<NavKey>
        get() = if (selectedIndex == 0) {
            listOf(element = startRoute)
        } else {
            listOf(
                startRoute,
                topLevelRoute,
            )
        }

    /** Raw routes and Navigation 3 content keys for the top-level destinations. */
    val topLevelContentKeys: Set<Any> = destinations.flatMap { dest ->
        listOf(
            dest.route,
            NavEntry(key = dest.route) {}.contentKey,
        )
    }.toSet()

    fun switchTo(route: NavKey) {
        val index = destinations.indexOfFirst { it.route == route }
        if (index >= 0) selectedIndex = index
    }

    fun goBack() {
        val stack = currentStack
        when {
            stack.size > 1 -> stack.removeLastOrNull()
            selectedIndex != 0 -> selectedIndex = 0
        }
    }

    @Composable
    fun rememberEntries(
        entryProvider: (NavKey) -> NavEntry<NavKey>,
        entryDecorator: NavEntryDecorator<NavKey>,
    ): SnapshotStateList<NavEntry<NavKey>> {
        val decoratedByRoute = LinkedHashMap<NavKey, List<NavEntry<NavKey>>>()
        for (dest in destinations) {
            decoratedByRoute[dest.route] = rememberDecoratedNavEntries(
                backStack = backStacks.getValue(dest.route),
                entryDecorators = listOf(
                    rememberSaveableStateHolderNavEntryDecorator(),
                    rememberViewModelStoreNavEntryDecorator(),
                    entryDecorator,
                ),
                entryProvider = entryProvider,
            )
        }
        return stacksInUse.flatMap { decoratedByRoute.getValue(key = it) }.toMutableStateList()
    }
}

fun TopLevelNavState.isNavigationBetweenTopLevelDestinations(
    initialState: Scene<NavKey>,
    targetState: Scene<NavKey>,
): Boolean = topLevelContentKeys.run {
    contains(initialState.entries.lastOrNull()?.contentKey) &&
        contains(targetState.entries.lastOrNull()?.contentKey)
}

// Timings measured from the system activity transition (ColorOS 16 Settings), which apps can't
// borrow directly for in-activity navigation.
private const val PUSH_DURATION_MILLIS = 320
private const val POP_DURATION_MILLIS = 360
private val PushEasing = CubicBezierEasing(
    0.3f,
    0.7f,
    0.5f,
    1f,
)
private val PopEasing = CubicBezierEasing(
    0.3f,
    0.3f,
    0.3f,
    1f,
)
private const val PARALLAX_FRACTION = 0.3f
private const val PREDICTIVE_PARALLAX_FRACTION = 0.25f
private const val MAX_SCRIM_ALPHA = 0.5f

// Quick Back can select the pop spec while the animated scenes still describe the push.
// Keep the direction tied to those scenes so the slide can reverse smoothly.
private fun Scene<NavKey>.isPoppingTo(targetState: Scene<NavKey>): Boolean = previousEntries.any {
    it.contentKey == targetState.entries.lastOrNull()?.contentKey
}

internal fun TopLevelNavState.navigationTransition(
    initialState: Scene<NavKey>,
    targetState: Scene<NavKey>,
    isPredictive: Boolean = false,
): ContentTransform {
    if (isNavigationBetweenTopLevelDestinations(
            initialState = initialState,
            targetState = targetState,
        )
    ) {
        return fadeIn(
            animationSpec = tween(
                durationMillis = 200,
                easing = LinearEasing,
            ),
        ) togetherWith
            fadeOut(
                animationSpec = tween(
                    durationMillis = 200,
                    easing = LinearEasing,
                ),
            )
    }

    val isPop = initialState.isPoppingTo(targetState)
    // Predictive back seeks this transition with the gesture progress, so keep it linear to track
    // the finger.
    val animationSpec = when {
        isPredictive -> tween<IntOffset>(
            durationMillis = POP_DURATION_MILLIS,
            easing = LinearEasing,
        )

        isPop -> tween(
            durationMillis = POP_DURATION_MILLIS,
            easing = PopEasing,
        )

        else -> tween(
            durationMillis = PUSH_DURATION_MILLIS,
            easing = PushEasing,
        )
    }
    val parallax = if (isPredictive) PREDICTIVE_PARALLAX_FRACTION else PARALLAX_FRACTION
    return slideInHorizontally(
        initialOffsetX = { if (isPop) -(it * parallax).toInt() else it },
        animationSpec = animationSpec,
    ) togetherWith slideOutHorizontally(
        targetOffsetX = { if (isPop) it else -(it * parallax).toInt() },
        animationSpec = animationSpec,
    )
}

/**
 * Matches the system activity transition: dims the screen underneath a push or pop and clips the
 * screen on top to the display's rounded corners, when the system reports them.
 */
@Composable
internal fun TopLevelNavState.navigationTransitionModifier(entry: NavEntry<NavKey>): Modifier {
    val visibility = LocalNavAnimatedContentScope.current.transition

    @Suppress("UNCHECKED_CAST")
    val scenes = visibility.parentTransition as? Transition<Scene<NavKey>> ?: return Modifier
    val initialState = scenes.currentState
    val targetState = scenes.targetState
    val isPop = initialState.isPoppingTo(targetState)
    val scrimAlpha = visibility.animateFloat(
        transitionSpec = {
            tween(
                durationMillis = if (isPop) POP_DURATION_MILLIS else PUSH_DURATION_MILLIS,
                easing = LinearEasing,
            )
        },
        label = "navigation_scrim",
    ) { if (it == EnterExitState.Visible) 0f else MAX_SCRIM_ALPHA }
    val cornerShape = rememberDisplayCornerShape()

    val isSliding = initialState != targetState &&
        !isNavigationBetweenTopLevelDestinations(
            initialState,
            targetState,
        )
    val bottomScene = if (isPop) targetState else initialState
    val drawScrim = isSliding && entry.contentKey == bottomScene.entries.lastOrNull()?.contentKey
    // Keep the drawing modifier in place when the slide settles to avoid swapping graphics layers.
    return Modifier.drawWithCache {
        val cornerPath = if (isSliding && !drawScrim && cornerShape != null) {
            val outline = cornerShape.createOutline(
                size = size,
                layoutDirection = layoutDirection,
                density = this,
            )
            Path().apply { addOutline(outline) }
        } else {
            null
        }
        onDrawWithContent {
            if (cornerPath != null) {
                clipPath(cornerPath) { this@onDrawWithContent.drawContent() }
            } else {
                drawContent()
            }
            if (drawScrim) {
                drawRect(
                    color = Color.Black,
                    alpha = scrimAlpha.value,
                )
            }
        }
    }
}

@Composable
private fun rememberDisplayCornerShape(): Shape? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
    val insets = LocalView.current.rootWindowInsets ?: return null
    return remember(insets) {
        fun radius(position: Int) = insets.getRoundedCorner(position)?.radius?.toFloat() ?: 0f
        val topLeft = radius(RoundedCorner.POSITION_TOP_LEFT)
        val topRight = radius(RoundedCorner.POSITION_TOP_RIGHT)
        val bottomRight = radius(RoundedCorner.POSITION_BOTTOM_RIGHT)
        val bottomLeft = radius(RoundedCorner.POSITION_BOTTOM_LEFT)
        if (topLeft + topRight + bottomRight + bottomLeft == 0f) {
            null
        } else {
            AbsoluteRoundedCornerShape(
                topLeft = topLeft,
                topRight = topRight,
                bottomRight = bottomRight,
                bottomLeft = bottomLeft,
            )
        }
    }
}

private val FLOATING_BAR_HEIGHT = 56.dp
private val FLOATING_BAR_GAP = 8.dp
private val FLOATING_BAR_PADDING_SMALL = 8.dp
private val FLOATING_BAR_PADDING_MEDIUM = 16.dp
private val FLOATING_BAR_PADDING_LARGE = 24.dp

/**
 * Material 3 Expressive floating navigation bar and circular primary action button,
 * adapted from Pingogram's floating pill navigation architecture.
 */
@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun NextNavigationBar(
    state: TopLevelNavState,
    fabState: TopLevelFabState?,
    contentFocusRequester: FocusRequester,
    fabFocusRequester: FocusRequester,
    showFabOnly: Boolean = false,
) {
    val isTv = LocalContext.current.isTelevision
    val motionScheme = MaterialTheme.motionScheme
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .thenIf(condition = !showFabOnly) {
                background(
                    brush = Brush.verticalGradient(
                        colors = listOf(
                            Color.Transparent,
                            MaterialTheme.colorScheme.background.copy(alpha = 0.92f),
                        ),
                    ),
                )
            }
            .navigationBarsPadding()
            .windowInsetsPadding(WindowInsets.displayCutout.only(WindowInsetsSides.Horizontal))
            .padding(bottom = FloatingToolbarDefaults.ScreenOffset)
            .padding(horizontal = FloatingToolbarDefaults.ScreenOffset)
            .thenIf(condition = !showFabOnly) { pointerInput(key1 = Unit) {} },
        contentAlignment = Alignment.BottomCenter,
    ) {
        if (showFabOnly) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Spacer(Modifier.weight(weight = 1f))
                fabState?.let { fab ->
                    ExpressiveTopLevelFab(
                        fab = fab,
                        isTv = isTv,
                        contentFocusRequester = contentFocusRequester,
                        fabFocusRequester = fabFocusRequester,
                        motionScheme = motionScheme,
                    )
                }
            }
        } else {
            BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
                val showLabels = labelsFit(
                    destinations = state.destinations,
                    maxWidth = maxWidth - FLOATING_BAR_HEIGHT - FLOATING_BAR_GAP,
                )
                PillAndButton(
                    gap = FLOATING_BAR_GAP,
                    buttonWidth = FLOATING_BAR_HEIGHT,
                ) {
                    NavigationView(
                        destinations = state.destinations,
                        isSelected = { it.route == state.topLevelRoute },
                        showLabels = showLabels,
                        onDestinationClick = { state.switchTo(it.route) },
                    )
                    fabState?.let { fab ->
                        ExpressiveTopLevelFab(
                            fab = fab,
                            isTv = isTv,
                            contentFocusRequester = contentFocusRequester,
                            fabFocusRequester = fabFocusRequester,
                            motionScheme = motionScheme,
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun ExpressiveTopLevelFab(
    fab: TopLevelFabState,
    isTv: Boolean,
    contentFocusRequester: FocusRequester,
    fabFocusRequester: FocusRequester,
    motionScheme: androidx.compose.material3.MotionScheme,
) {
    FloatingToolbarDefaults.StandardFloatingActionButton(
        onClick = fab.onClick,
        modifier = Modifier
            .size(FLOATING_BAR_HEIGHT)
            .testTag(tag = "top_level_fab")
            .focusRequester(focusRequester = fabFocusRequester)
            .tvFocusRing(shape = CircleShape)
            .focusProperties {
                if (isTv) {
                    up = fab.upFocusRequester.takeUnless { it == FocusRequester.Default }
                        ?: contentFocusRequester
                }
            },
        shape = CircleShape,
        containerColor = MaterialTheme.colorScheme.primaryContainer,
        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
    ) {
        AnimatedContent(
            targetState = fab,
            transitionSpec = {
                fadeIn(animationSpec = motionScheme.fastEffectsSpec()) +
                    scaleIn(
                        animationSpec = motionScheme.fastSpatialSpec(),
                        initialScale = 0.65f,
                    ) togetherWith
                    fadeOut(animationSpec = motionScheme.fastEffectsSpec()) +
                    scaleOut(
                        animationSpec = motionScheme.fastSpatialSpec(),
                        targetScale = 0.65f,
                    )
            },
            label = "fab_icon_swap",
        ) { currentFab ->
            Icon(
                imageVector = currentFab.icon,
                contentDescription = null,
            )
        }
    }
}

/**
 * Places the navigation pill centered while reserving room for the circular action button at the
 * end, shifting the pill toward the start only by the deficit on narrower screens.
 */
@Composable
private fun PillAndButton(
    gap: Dp,
    buttonWidth: Dp,
    content: @Composable () -> Unit,
) {
    Layout(content = content) { measurables, constraints ->
        val loose = constraints.copy(
            minWidth = 0,
            minHeight = 0,
        )
        val pill = measurables[0].measure(loose)
        val button = measurables.getOrNull(1)?.measure(loose)
        val gapPx = gap.roundToPx()
        val width = constraints.maxWidth
        val height = maxOf(
            pill.height,
            button?.height ?: 0,
        )
        val centred = (width - pill.width) / 2
        val room = maxOf(
            button?.width ?: 0,
            buttonWidth.roundToPx(),
        )
        val missing = centred + pill.width + gapPx + room - width
        val pillX = (centred - missing.coerceAtLeast(0)).coerceAtLeast(0)
        layout(
            width,
            height,
        ) {
            pill.placeRelative(
                pillX,
                (height - pill.height) / 2,
            )
            button?.placeRelative(
                pillX + pill.width + gapPx,
                (height - button.height) / 2,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun NavigationView(
    modifier: Modifier = Modifier,
    destinations: List<TopLevelDestination>,
    isSelected: (TopLevelDestination) -> Boolean,
    showLabels: Boolean = true,
    onDestinationClick: (TopLevelDestination) -> Unit,
) {
    Surface(
        modifier = modifier,
        shape = FloatingToolbarDefaults.ContainerShape,
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
        shadowElevation = FloatingToolbarDefaults.ContainerExpandedElevationWithFab,
    ) {
        val colors = MaterialTheme.colorScheme
        val selectedColors = colors.secondaryContainer to colors.onSecondaryContainer
        Row(
            modifier = Modifier
                .height(FLOATING_BAR_HEIGHT)
                .padding(horizontal = FLOATING_BAR_PADDING_SMALL)
                .selectableGroup(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            destinations.forEach { destination ->
                val selected = isSelected(destination)
                NavigationTab(
                    destination = destination,
                    selected = selected,
                    showLabel = showLabels || selected,
                    selectedColors = selectedColors,
                    onClick = { onDestinationClick(destination) },
                    modifier = Modifier.fillMaxHeight(),
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun NavigationTab(
    destination: TopLevelDestination,
    selected: Boolean,
    showLabel: Boolean,
    selectedColors: Pair<Color, Color>,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val motionScheme = MaterialTheme.motionScheme
    val label = stringResource(destination.labelRes)
    val (indicatorColor, selectedContent) = selectedColors
    val indicatorAlpha by animateFloatAsState(
        targetValue = if (selected) 1f else 0f,
        animationSpec = motionScheme.defaultEffectsSpec(),
        label = "tab_indicator_alpha",
    )
    val indicatorWidth by animateFloatAsState(
        targetValue = if (selected) 1f else 0f,
        animationSpec = motionScheme.fastSpatialSpec(),
        label = "tab_indicator_width",
    )
    val defaultContentColor = LocalContentColor.current
    val contentColor by animateColorAsState(
        targetValue = if (selected) selectedContent else defaultContentColor,
        animationSpec = motionScheme.defaultEffectsSpec(),
        label = "tab_content_color",
    )
    val iconShown = selected || !showLabel
    val iconWidth by animateFloatAsState(
        targetValue = if (iconShown) 1f else 0f,
        animationSpec = motionScheme.fastSpatialSpec(),
        label = "tab_icon_width",
    )
    val iconAlpha by animateFloatAsState(
        targetValue = if (iconShown) 1f else 0f,
        animationSpec = motionScheme.fastEffectsSpec(),
        label = "tab_icon_alpha",
    )
    val interactionSource = remember { MutableInteractionSource() }

    Row(
        modifier = modifier
            .testTag(tag = "nav_${destination.name.lowercase()}")
            .tvFocusRing(shape = CircleShape)
            .semantics { contentDescription = label }
            .selectable(
                selected = selected,
                onClick = onClick,
                role = Role.Tab,
                interactionSource = interactionSource,
                indication = null,
            )
            .padding(vertical = FLOATING_BAR_PADDING_SMALL)
            .clip(shape = CircleShape)
            .indication(
                interactionSource = interactionSource,
                indication = ripple(),
            )
            .tabIndicator(
                color = indicatorColor,
                width = { indicatorWidth },
                alpha = { indicatorAlpha },
            )
            .padding(horizontal = FLOATING_BAR_PADDING_MEDIUM),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val extraRoom = Modifier
            .revealHorizontally { indicatorWidth.coerceIn(0f..1f) }
            .width(FLOATING_BAR_PADDING_LARGE - FLOATING_BAR_PADDING_MEDIUM)
        Spacer(modifier = extraRoom)
        Row(
            modifier = Modifier
                .revealHorizontally { iconWidth.coerceIn(0f..1f) }
                .graphicsLayer { alpha = iconAlpha },
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val icon = if (selected) destination.selectedIcon else destination.unselectedIcon
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = contentColor,
                modifier = Modifier.size(22.dp),
            )
            if (showLabel) {
                Spacer(modifier = Modifier.width(FLOATING_BAR_PADDING_SMALL))
            }
        }
        if (showLabel) {
            val typography = MaterialTheme.typography
            Text(
                text = label,
                color = contentColor,
                style = if (selected) typography.labelLargeEmphasized else typography.labelLarge,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Clip,
            )
        }
        Spacer(modifier = extraRoom)
    }
}

private fun Modifier.revealHorizontally(fraction: () -> Float): Modifier =
    layout { measurable, constraints ->
        val placeable = measurable.measure(constraints)
        val width = (placeable.width * fraction().coerceAtLeast(0f)).roundToInt()
        layout(
            width,
            placeable.height,
        ) {
            placeable.placeRelative(
                0,
                0,
            )
        }
    }

private fun Modifier.tabIndicator(
    color: Color,
    width: () -> Float,
    alpha: () -> Float,
): Modifier = drawBehind {
    val pillWidth = size.width * width().coerceAtLeast(0f)
    drawRoundRect(
        color = color,
        topLeft = Offset(
            x = (size.width - pillWidth) / 2f,
            y = 0f,
        ),
        size = Size(
            width = pillWidth,
            height = size.height,
        ),
        cornerRadius = CornerRadius(
            x = size.height / 2f,
            y = size.height / 2f,
        ),
        alpha = alpha().coerceIn(0f..1f),
    )
}

private object NavigationLabelWidths {
    data class Key(
        val labels: List<String>,
        val label: TextStyle,
        val emphasized: TextStyle,
        val density: Float,
        val fontScale: Float,
        val layoutDirection: LayoutDirection,
    )

    private val widths = ConcurrentHashMap<Key, Int>()

    fun widthPx(
        key: Key,
        measurer: () -> TextMeasurer,
    ): Int = widths[key] ?: measure(
        key,
        measurer(),
    ).also { widths[key] = it }

    private fun measure(
        key: Key,
        measurer: TextMeasurer,
    ): Int {
        fun width(
            label: String,
            style: TextStyle,
        ): Int = measurer.measure(
            text = label,
            style = style,
            maxLines = 1,
        ).size.width

        val labelStyle = key.label.withoutEmojiSupport()
        val emphasizedStyle = key.emphasized.withoutEmojiSupport()
        val plain = key.labels.map {
            width(
                it,
                labelStyle,
            )
        }
        val growth = key.labels.indices.maxOf {
            width(
                key.labels[it],
                emphasizedStyle,
            ) - plain[it]
        }
        return plain.sum() + growth
    }

    private fun TextStyle.withoutEmojiSupport(): TextStyle {
        val paragraph = platformStyle?.paragraphStyle ?: PlatformParagraphStyle.Default
        return copy(
            platformStyle = PlatformTextStyle(
                spanStyle = platformStyle?.spanStyle,
                paragraphStyle = PlatformParagraphStyle(
                    emojiSupportMatch = EmojiSupportMatch.None,
                    includeFontPadding = paragraph.includeFontPadding,
                ),
            ),
        )
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun labelsFit(
    destinations: List<TopLevelDestination>,
    maxWidth: Dp,
): Boolean {
    val typography = MaterialTheme.typography
    val density = LocalDensity.current
    val layoutDirection = LocalLayoutDirection.current
    val labels = destinations.map { stringResource(it.labelRes) }
    val key = remember(
        labels,
        typography,
        density,
        layoutDirection,
    ) {
        NavigationLabelWidths.Key(
            labels = labels,
            label = typography.labelLarge,
            emphasized = typography.labelLargeEmphasized,
            density = density.density,
            fontScale = density.fontScale,
            layoutDirection = layoutDirection,
        )
    }
    val textMeasurer = rememberTextMeasurer(cacheSize = 0)
    val labelsWidth = remember(key) { NavigationLabelWidths.widthPx(key) { textMeasurer } }
    return with(density) {
        val tabPadding =
            FLOATING_BAR_PADDING_MEDIUM * 2 * (key.labels.size - 1) + FLOATING_BAR_PADDING_LARGE * 2
        val iconAndGap = 22.dp + FLOATING_BAR_PADDING_SMALL
        val toolbarPadding = FLOATING_BAR_PADDING_SMALL * 2
        labelsWidth.toDp() + tabPadding + iconAndGap + toolbarPadding <= maxWidth
    }
}

/**
 * Material 3 Expressive adaptive rail using [WideNavigationRail] (collapsed on medium/landscape
 * windows, expanded on large desktop/tablet widths).
 */
@OptIn(
    ExperimentalMaterial3Api::class,
    ExperimentalMaterial3ExpressiveApi::class,
)
@Composable
fun NextNavigationRail(
    state: TopLevelNavState,
    modifier: Modifier = Modifier,
    expanded: Boolean = false,
) {
    val railState = rememberWideNavigationRailState(
        initialValue = if (expanded) {
            WideNavigationRailValue.Expanded
        } else {
            WideNavigationRailValue.Collapsed
        },
    )
    LaunchedEffect(expanded) {
        if (expanded) {
            railState.expand()
        } else {
            railState.collapse()
        }
    }
    val railExpanded = railState.targetValue == WideNavigationRailValue.Expanded

    WideNavigationRail(
        modifier = modifier.fillMaxHeight(),
        state = railState,
        colors = WideNavigationRailDefaults.colors(
            containerColor = MaterialTheme.colorScheme.surfaceContainer,
        ),
        arrangement = Arrangement.Center,
    ) {
        state.destinations.forEach { dest ->
            val selected = state.topLevelRoute == dest.route
            val label = stringResource(dest.labelRes)
            WideNavigationRailItem(
                selected = selected,
                onClick = { state.switchTo(dest.route) },
                railExpanded = railExpanded,
                icon = {
                    Icon(
                        imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                        contentDescription = null,
                        modifier = Modifier.size(24.dp),
                    )
                },
                label = {
                    Text(
                        text = label,
                        style = if (selected) {
                            MaterialTheme.typography.labelLargeEmphasized
                        } else {
                            MaterialTheme.typography.labelLarge
                        },
                        maxLines = 1,
                    )
                },
                modifier = Modifier
                    .tvFocusRing(shape = CircleShape)
                    .semantics {
                        contentDescription = label
                        role = Role.Tab
                    },
            )
        }
    }
}
