// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// A virtual TextEffect carries immutable text presentation metadata. Android
// uses RN's stock node because its renderer and app library can have separate RTTI.
#pragma once
#include "NativeTextColors.h"
#include "NativeTextMetrics.h"
#include "NativeTextFonts.h"
#include "NativeTextDecoration.h"
#include "NativeTextShadow.h"
#include <react/renderer/components/AltrooMuiNativeHostSpec/ShadowNodes.h>
#include <react/renderer/components/text/TextEffectShadowNode.h>
#include <react/renderer/components/view/conversions.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>
#include <react/renderer/core/propsConversions.h>
#include <array>
#include <cmath>
#include <cstdint>
#include <memory>
#include <stdexcept>
#include <string>
#include <string_view>

#include "StructuralComponentName.h"
namespace altroo::text_color {
using namespace facebook::react;
class ColorMarkerProps final : public TextEffectProps {
 public:
  ColorMarkerProps() = default;
  ColorMarkerProps(const PropsParserContext &context, const ColorMarkerProps &source,
                   const RawProps &rawProps)
      : TextEffectProps(context, source, rawProps),
        colorProgramme(convertRawProp(context, rawProps, "colorProgramme",
                                      source.colorProgramme, folly::dynamic(nullptr))),
        prepared(colorProgramme == source.colorProgramme
                     ? source.prepared : prepareColorBinding(context, colorProgramme)),
        metricProgramme(convertRawProp(context, rawProps, "metricProgramme", source.metricProgramme, folly::dynamic(nullptr))),
        metrics(metricProgramme == source.metricProgramme ? source.metrics : altroo::text_metrics::preparePresentation(metricProgramme)),
        fontProgramme(convertRawProp(context, rawProps, "fontProgramme", source.fontProgramme, folly::dynamic(nullptr))),
        fonts(fontProgramme == source.fontProgramme ? source.fonts : altroo::text_fonts::preparePresentation(context, fontProgramme)),
        decorationProgramme(convertRawProp(context, rawProps, "decorationProgramme",
                                            source.decorationProgramme, folly::dynamic(nullptr))),
        shadowProgramme(convertRawProp(context, rawProps, "shadowProgramme",
                                       source.shadowProgramme, folly::dynamic(nullptr))),
        shadow(shadowProgramme == source.shadowProgramme
                   ? source.shadow : text_shadow::prepareBinding(context, shadowProgramme)) {
    // This empty marker cannot adopt an effect name from ordinary TextEffect props.
    effectName.clear();
    effectProps = nullptr;
    if (decorationProgramme.isObject() && decorationProgramme.count("schema")) {
      decoration = decorationProgramme == source.decorationProgramme
          ? source.decoration : text_decoration::prepareBinding(context, decorationProgramme);
      applyDecorationEffect(decoration->ordinary.effect);
    } else if (text_decoration::validEffect(decorationProgramme)) {
      applyDecorationEffect(decorationProgramme);
    }
  }
  folly::dynamic colorProgramme{nullptr};
  std::shared_ptr<const ColorBinding> prepared;
  folly::dynamic metricProgramme{nullptr};
  std::shared_ptr<const altroo::text_metrics::Presentation> metrics;
  folly::dynamic fontProgramme{nullptr};
  std::shared_ptr<const altroo::text_fonts::Presentation> fonts;
  folly::dynamic decorationProgramme{nullptr};
  std::shared_ptr<const text_decoration::Binding> decoration;
  folly::dynamic shadowProgramme{nullptr};
  std::shared_ptr<const text_shadow::Binding> shadow;
  void applyDecorationEffect(const folly::dynamic &effect) {
    effectName = text_decoration::markerName;
    effectProps = effect;
  }
#ifdef RN_SERIALIZABLE_STATE
  ComponentName getDiffPropsImplementationTarget() const override {
    return "AltrooMUITextColorMarker";
  }
  folly::dynamic getDiffProps(const Props *previous) const override {
    const auto *before = previous ? static_cast<const ColorMarkerProps *>(previous) : nullptr;
    folly::dynamic result = folly::dynamic::object();
    if (!before || colorProgramme != before->colorProgramme)
      result["colorProgramme"] = colorProgramme;
    if (!before || metricProgramme != before->metricProgramme)
      result["metricProgramme"] = metricProgramme;
    if (!before || fontProgramme != before->fontProgramme)
      result["fontProgramme"] = fontProgramme;
    if (!before || decorationProgramme != before->decorationProgramme)
      result["decorationProgramme"] = decorationProgramme;
    if (!before || shadowProgramme != before->shadowProgramme)
      result["shadowProgramme"] = shadowProgramme;
    return result;
  }
#endif
};
// Own fields use classic prop preparation even with the global iterator flag.
static_assert(!HasIteratorSetterCtor<ColorMarkerProps>);
// The owned name has one canonical address across autolinking and the host
// library. The Props base remains TextEffectProps for stock BaseText traversal.
class ColorMarkerShadowNode final : public ConcreteShadowNode<
    AltrooTextColorMarkerName, TextEffectShadowNode, ColorMarkerProps,
    TextEffectEventEmitter> {
 public:
  using ConcreteShadowNode::ConcreteShadowNode;
};
using ColorMarkerComponentDescriptor = ConcreteComponentDescriptor<ColorMarkerShadowNode>;
#ifdef ANDROID
inline constexpr std::string_view stockMarkerName = "AltrooMUITextPresentationV1";
inline const TextEffectProps *stockMarker(const ShadowNode &node) {
  if (node.getComponentHandle() != TextEffectShadowNode::Handle() || !node.getProps()) return nullptr;
  const auto &props = static_cast<const TextEffectProps &>(*node.getProps());
  return props.effectName == stockMarkerName ? &props : nullptr;
}
inline std::shared_ptr<const ColorMarkerProps> prepareStockMarker(
    const ShadowNode &node, const TextEffectProps &props) {
  static const auto parser = [] {
    RawPropsParser result;
    result.prepare<ColorMarkerProps>();
    return result;
  }();
  auto context = node.getComponentDescriptor().getContextContainer();
  if (!context || !props.effectProps.isObject()) throw std::invalid_argument("Invalid native text marker");
  const auto *paint = props.effectProps.get_ptr("paint");
  if (!paint || !text_decoration::validEffect(*paint))
    throw std::invalid_argument("Invalid native text marker paint");
  auto raw = RawProps(props.effectProps);
  raw.parse(parser);
  return std::make_shared<const ColorMarkerProps>(
      PropsParserContext(node.getSurfaceId(), *context), ColorMarkerProps{}, raw);
}
#endif
} // namespace altroo::text_color
namespace facebook::react {
using AltrooTextColorMarkerComponentDescriptor = altroo::text_color::ColorMarkerComponentDescriptor;
}
