// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Compile exact production resolver with finite data/COW doubles, not RN/Yoga.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir, rm, copyFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const production = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../common/cpp');
const sources = {
  // language=TEXT
  'adapter/Framework.h': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Finite scheduling/data double. No RN/Yoga layout or runtime-reference proof.
#pragma once
#include <atomic>
#include <functional>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>
#include <array>
#include <optional>
#include <cmath>
#include <limits>
namespace facebook::yoga {
enum class Edge { Bottom, Vertical, All };
enum class Direction { Inherit, LTR, RTL };
struct FloatOptional { float number; float unwrap() const {return number;} };
struct StyleLength {
 float number{};bool defined{};
 static StyleLength points(float value){return {value,true};}
 bool isUndefined() const{return !defined;}
 bool isPoints() const{return defined;}
 FloatOptional value() const{return {number};}
 bool operator==(const StyleLength&)const=default;
};
struct Style {
 using Length=StyleLength;
 std::array<Length,3> values{};
 bool hidden{};float width{40},height{40};
 Direction localDirection{Direction::Inherit};
 Direction direction()const{return localDirection;}
 void setDirection(Direction value){localDirection=value;}
 Length padding(Edge edge)const{return values[static_cast<int>(edge)];}
 void setPadding(Edge edge,Length value){values[static_cast<int>(edge)]=value;}
};
}
namespace facebook::react {
#ifdef MODEL_DOUBLE_FLOAT
using Float=double;
#else
using Float=float;
#endif
using Tag = int;
using SurfaceId = int;
using ComponentHandle = const void *;
using SharedColor = std::optional<unsigned>;
enum class TextAlignment { Natural, Left, Center, Right, Justified, Start, End };
struct Size {Float width,height;bool operator==(const Size &)const=default;};
struct TextAttributes {
 std::optional<Size> textShadowOffset;
 Float textShadowRadius{std::numeric_limits<Float>::quiet_NaN()};
 SharedColor textShadowColor;
 std::optional<int> textDecorationLineType,textDecorationStyle;
 SharedColor textDecorationColor;
 std::optional<TextAlignment> alignment; std::string fontFamily; std::optional<int> fontWeight,fontStyle,fontVariant; std::optional<std::string> fontVariationSettings; SharedColor foregroundColor; Float fontSize{std::numeric_limits<Float>::quiet_NaN()}, lineHeight{std::numeric_limits<Float>::quiet_NaN()}, letterSpacing{std::numeric_limits<Float>::quiet_NaN()}; };
inline std::atomic<int> rawParses{0}, cloneCalls{0}, failCloneAt{0};
inline bool rejectParsing = false;
inline std::atomic<std::size_t> observedChildEntries{0};
struct PropsParserContext {};
struct RawProps {};
struct ComponentDescriptorParameters {};
class Props {
public:
  using Shared = std::shared_ptr<const Props>;
  mutable bool sealed = false;
  std::string nativeId;
  Props() = default;
  Props(const Props &source) : sealed(false), nativeId(source.nativeId) {};
  virtual ~Props() = default;
  void ensureUnsealed() const {
    if (sealed)
      throw std::logic_error("mutated sealed props");
  }
  void seal() const { sealed = true; }
};
class ViewProps : public Props {
public:
  yoga::Style yogaStyle;
  TextAttributes textAttributes;
  bool onTextLayout{};
  ViewProps() = default;
  ViewProps(const PropsParserContext &, const ViewProps &source,
            const RawProps &)
      : Props(source), yogaStyle(source.yogaStyle) {
    ++rawParses;
    if (rejectParsing)
      throw std::runtime_error("raw props parser rerun");
  }
};
template <class T>
T convertRawProp(const PropsParserContext &, const RawProps &, const char *,
                 T source, T) {
  return source;
}
struct ScrollViewState { int contentRevision{7}; };
struct ShadowNode;
struct ShadowNodeFragment {
  const Props::Shared &props = propsPlaceholder();
  const std::shared_ptr<const std::vector<std::shared_ptr<const ShadowNode>>>
      &children = childrenPlaceholder();
  const bool runtimeShadowNodeReference = true;
  static const Props::Shared &propsPlaceholder() {
    static Props::Shared p;
    return p;
  }
  static const std::shared_ptr<
      const std::vector<std::shared_ptr<const ShadowNode>>> &
  childrenPlaceholder() {
    static std::shared_ptr<const std::vector<std::shared_ptr<const ShadowNode>>>
        p;
    return p;
  }
};
struct ShadowNodeFamily {
  using Shared = std::shared_ptr<const ShadowNodeFamily>;
  Tag tag;
  SurfaceId surface;
  ComponentHandle handle;
  std::function<std::shared_ptr<ShadowNode>(const ShadowNode &,
                                            const ShadowNodeFragment &)>
      clone;
};
struct ShadowNodeTraits {
 enum class Trait : unsigned {ViewKind=1,RootNodeKind=2,Hidden=4,FormsView=64};
 unsigned bits{};
 void set(Trait value){bits|=static_cast<unsigned>(value);}
 bool check(Trait value)const{return (bits&static_cast<unsigned>(value))==static_cast<unsigned>(value);}
};
struct ShadowNode {
  Props::Shared props;
  std::shared_ptr<const std::vector<std::shared_ptr<const ShadowNode>>>
      children;
  ShadowNodeFamily::Shared family;
  ShadowNodeTraits traits;
  mutable bool sealed = false;
  std::shared_ptr<const ScrollViewState> scrollState;
  ShadowNode(const ShadowNodeFragment &fragment,
             const ShadowNodeFamily::Shared &owner, ShadowNodeTraits initialTraits)
      : props(fragment.props), children(fragment.children), family(owner), traits(initialTraits) {
    if (!children)
      children = std::make_shared<
          const std::vector<std::shared_ptr<const ShadowNode>>>();
  }
  ShadowNode(const ShadowNode &source, const ShadowNodeFragment &fragment)
      : props(fragment.props ? fragment.props : source.props),
        children(fragment.children ? fragment.children : source.children),
        family(source.family), traits(source.traits), scrollState(source.scrollState) {}
  virtual ~ShadowNode() = default;
  void ensureUnsealed() const { if(sealed) throw std::logic_error("mutated sealed node"); }
  const auto &getChildren() const {
    observedChildEntries += children->size();
    return *children;
  }
  const auto &getFamilyShared() const { return family; }
  const auto &getProps() const {return props;}
  Tag getTag() const { return family->tag; }
  SurfaceId getSurfaceId() const { return family->surface; }
  ComponentHandle getComponentHandle() const { return family->handle; }
  const ShadowNodeTraits &getTraits() const{return traits;}
  const char *getComponentName()const{return static_cast<const char*>(family->handle);}
  std::shared_ptr<ShadowNode> clone(const ShadowNodeFragment &fragment) const {
    const int count = ++cloneCalls;
    if (failCloneAt > 0 && count == failCloneAt)
      throw std::bad_alloc();
    return family->clone(*this, fragment);
  }
  void sealRecursive() const {
    sealed = true;
    props->seal();
    for (const auto &child : *children)
      if (child)
        child->sealRecursive();
  }
};
struct YogaLayoutableShadowNode : ShadowNode {
  using ShadowNode::ShadowNode;
};
template <const char *Name, class P = ViewProps>
struct ConcreteViewShadowNode : YogaLayoutableShadowNode {
  using YogaLayoutableShadowNode::YogaLayoutableShadowNode;
  const P &getConcreteProps() const { return static_cast<const P &>(*props); }
  static ComponentHandle Handle() { return Name; }
  static ShadowNodeTraits BaseTraits(){ShadowNodeTraits traits;traits.set(ShadowNodeTraits::Trait::ViewKind);return traits;}
};
template <class T> struct ConcreteComponentDescriptor {
  explicit ConcreteComponentDescriptor(const ComponentDescriptorParameters &) {
  };
};
inline const char ParagraphComponentName[]="Paragraph", RawTextComponentName[]="RawText";
using ParagraphProps = ViewProps;
using TextProps = ViewProps;
struct TextLayoutManager { explicit TextLayoutManager(int) {} };
enum class LayoutDirection { Undefined, LeftToRight, RightToLeft };
struct ParagraphShadowNode final : ConcreteViewShadowNode<ParagraphComponentName> {
  using ConcreteViewShadowNode::ConcreteViewShadowNode;
  std::shared_ptr<const TextLayoutManager> manager;
  struct Metrics { LayoutDirection layoutDirection{}; } metrics;
  bool getHasBeenPromoted() const { return metrics.layoutDirection != LayoutDirection::Undefined; }
  const Metrics &getLayoutMetrics() const { return metrics; }
  int getContextContainer() const { return 1; }
  void setTextLayoutManager(std::shared_ptr<const TextLayoutManager> value) {
    ensureUnsealed();
    manager=std::move(value);
  }
};
struct RawTextShadowNode final : ConcreteViewShadowNode<RawTextComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;static ShadowNodeTraits BaseTraits(){return {};}};
inline constexpr char fakeParagraphName[]="Paragraph";
struct FakeParagraph final : ConcreteViewShadowNode<fakeParagraphName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
inline constexpr char viewName[] = "View", rootName[] = "Root",
                      otherName[] = "Other";
struct ViewShadowNode : ConcreteViewShadowNode<viewName> {
  using ConcreteViewShadowNode::ConcreteViewShadowNode;
};
struct RootShadowNode : ConcreteViewShadowNode<rootName> {
  using ConcreteViewShadowNode::ConcreteViewShadowNode;
  using Unshared = std::shared_ptr<RootShadowNode>;
  static ShadowNodeTraits BaseTraits(){auto traits=ConcreteViewShadowNode::BaseTraits();traits.set(ShadowNodeTraits::Trait::RootNodeKind);return traits;}
};
struct OtherShadowNode : ConcreteViewShadowNode<otherName> {
  using ConcreteViewShadowNode::ConcreteViewShadowNode;
};

inline constexpr char AndroidHorizontalScrollContentViewShadowNodeComponentName[]="AndroidHorizontalScrollContentView";
inline const char ImageComponentName[]="Image", ScrollViewComponentName[]="ScrollView";
inline const char AndroidTextInputComponentName[]="AndroidTextInput", TextInputComponentName[]="TextInput";
inline constexpr char imageLookalike[]="Image", scrollLookalike[]="ScrollView", inputLookalike[]="TextInput";
inline const char AltrooPortalHostName[]="AltrooMUIPortalHost", AltrooPortalCanvasName[]="AltrooMUIPortalCanvas";
inline constexpr char textName[]="Text", traitName[]="OtherViewKind", textEffectName[]="TextEffect";
struct TextEffectShadowNode final : ConcreteViewShadowNode<textEffectName> {
 using ConcreteViewShadowNode::ConcreteViewShadowNode;
};
struct ImageShadowNode final : ConcreteViewShadowNode<ImageComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct AndroidTextInputShadowNode final : ConcreteViewShadowNode<AndroidTextInputComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct TextInputShadowNode final : ConcreteViewShadowNode<TextInputComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct ImageLookalike final : ConcreteViewShadowNode<imageLookalike> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct ScrollLookalike final : ConcreteViewShadowNode<scrollLookalike> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct InputLookalike final : ConcreteViewShadowNode<inputLookalike> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct PortalHost final : ConcreteViewShadowNode<AltrooPortalHostName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct PortalCanvas final : ConcreteViewShadowNode<AltrooPortalCanvasName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
inline constexpr char duplicateName[]="AndroidHorizontalScrollContentView";
struct AndroidHorizontalScrollContentViewShadowNode final : ConcreteViewShadowNode<AndroidHorizontalScrollContentViewShadowNodeComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct ScrollViewShadowNode final : ConcreteViewShadowNode<ScrollViewComponentName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct TextShadowNode final : ConcreteViewShadowNode<textName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;static ShadowNodeTraits BaseTraits(){ShadowNodeTraits traits;
#ifdef ANDROID
traits.set(ShadowNodeTraits::Trait::FormsView);
#endif
return traits;}};
struct ArbitraryViewKindShadowNode final : ConcreteViewShadowNode<traitName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
inline const char interactiveName[]="AltrooMUIInteractiveView",pickerName[]="AltrooMUINativePicker",editorName[]="AltrooMUITextInput",svgName[]="RNSVGSvgView",svgAndroidName[]="RNSVGSvgViewAndroid",virtualName[]="VirtualView",virtualCopyName[]="VirtualView",modalName[]="ModalHostView",accessoryName[]="InputAccessory",layoutOnlyName[]="LayoutConformance";
struct AltrooMUIInteractiveViewProps : ViewProps {std::string muiDirectionOwner; bool muiDirectionFallbackRtl{}; std::optional<float> leftBorder,rightBorder;};
struct AltrooMUIInteractiveViewShadowNode : ConcreteViewShadowNode<interactiveName,AltrooMUIInteractiveViewProps>{
 using ConcreteViewShadowNode::ConcreteViewShadowNode;
};
class AltrooInteractiveViewShadowNode;
using InteractiveHost=AltrooInteractiveViewShadowNode;
struct PickerHost final : ConcreteViewShadowNode<pickerName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct EditorHost final : ConcreteViewShadowNode<editorName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct SvgHost final : ConcreteViewShadowNode<svgName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct SvgAndroidHost final : ConcreteViewShadowNode<svgAndroidName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct VirtualHost final : ConcreteViewShadowNode<virtualName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct VirtualCopyHost final : ConcreteViewShadowNode<virtualCopyName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;};
struct ModalHost final : ConcreteViewShadowNode<modalName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;static ShadowNodeTraits BaseTraits(){auto traits=ConcreteViewShadowNode::BaseTraits();traits.set(ShadowNodeTraits::Trait::RootNodeKind);return traits;}};
struct AccessoryHost final : ConcreteViewShadowNode<accessoryName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;static ShadowNodeTraits BaseTraits(){return ModalHost::BaseTraits();}};
struct LayoutOnly final : ConcreteViewShadowNode<layoutOnlyName>{using ConcreteViewShadowNode::ConcreteViewShadowNode;static ShadowNodeTraits BaseTraits(){return {};}};
struct SameNameWrongHandle final : ConcreteViewShadowNode<duplicateName> {using ConcreteViewShadowNode::ConcreteViewShadowNode;};
} // namespace facebook::react
`,
  // language=TEXT
  'adapter/AltrooStructuralViewShadowNode.h': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Bounded typed-props/model only. Does not implement RN conversion/Yoga/layout/state transport.
#pragma once
#include "Framework.h"
#include "NativeMetricData.h"
#include "NativeFontData.h"
namespace altroo::text_color {
struct ColorParent {std::string owner,key;};
struct ColorBank { std::optional<ColorParent> parent;std::string key; std::array<facebook::react::SharedColor,8> colors; facebook::react::SharedColor ordinary; };
struct ColorBinding { std::string owner,key; facebook::react::SharedColor ordinary; };
}
namespace altroo::owned_transport_proof {
struct PeerClass {std::string cacheKey,css;bool eligible{};};
struct PeerIdentity {bool expanded{};std::vector<PeerClass> classes;};
struct PeerObservation {int surface{},subject{},parent{},previous{};bool expanded{};};
enum class Programme {Numeric,ExplicitPair,PeerOnly,InheritedDirection};
struct Pair {
 std::shared_ptr<const facebook::react::ViewProps> normal,last;
 std::vector<std::shared_ptr<const facebook::react::ViewProps>> cases{std::size_t(8)};
 bool structural()const{return cases[0]!=nullptr;}
 std::size_t count()const{return structural()?cases.size():8;}
 std::uint8_t ordinaryIndex()const{return static_cast<std::uint8_t>(count());}
 const auto& at(std::uint8_t facts)const{return structural()?cases.at(facts):(facts&1?last:normal);}
};
struct Prepared {std::shared_ptr<const facebook::react::ViewProps> unselected;Pair candidates;bool parentSelector{},directionSource{};std::string owner;std::shared_ptr<const PeerIdentity> peer;std::optional<PeerObservation> observation;Programme programme{Programme::Numeric};std::shared_ptr<const altroo::text_color::ColorBank> textColors;std::uint16_t textColorBarriers{511};std::shared_ptr<const altroo::text_metrics::Bank> textMetrics;std::shared_ptr<const altroo::text_fonts::Bank> textFonts;std::string textDecoration,textShadow;};
using PreparedData=Prepared;
struct OwnedProps : facebook::react::ViewProps {
 double normalPaddingBottom{16},lastPaddingBottom{24};bool selectedLast{};std::uint8_t selectedCase{};
 std::shared_ptr<const Prepared> prepared;
};
inline std::shared_ptr<const OwnedProps> select(std::shared_ptr<const OwnedProps> source,std::uint8_t facts){
 if(source->selectedCase==facts)return source;
 auto next=std::make_shared<OwnedProps>(*source);next->selectedCase=facts;next->selectedLast=facts!=source->prepared->candidates.ordinaryIndex()&&(facts&1);
 next->yogaStyle=(facts==source->prepared->candidates.ordinaryIndex()?source->prepared->unselected:source->prepared->candidates.at(facts))->yogaStyle;
 return next;
}
}
namespace facebook::react {
inline constexpr char ownedName[]="AltrooMUIStructuralView";
struct AltrooStructuralViewShadowNode final : ConcreteViewShadowNode<ownedName,altroo::owned_transport_proof::OwnedProps> {
 using ConcreteViewShadowNode::ConcreteViewShadowNode;
};
}
`,
  // language=TEXT
  'adapter/AltrooTextColorMarker.h': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once
#include "AltrooStructuralViewShadowNode.h"
#include "StructuralComponentName.h"
#include "NativeTextShadowPaint.h"
namespace folly { using dynamic = int; }
namespace altroo::text_decoration {
struct Paint {
 std::optional<int> line,style;
 facebook::react::SharedColor color;
 bool ownsColor{true};
 folly::dynamic effect{};
 bool changes(const facebook::react::TextAttributes &current) const {
  return line!=current.textDecorationLineType || style!=current.textDecorationStyle ||
    (ownsColor && color!=current.textDecorationColor);
 }
 void apply(facebook::react::TextAttributes &current) const {
  current.textDecorationLineType=line;
  current.textDecorationStyle=style;
  if(ownsColor)current.textDecorationColor=color;
 }
};
struct Binding {std::string owner,key;Paint ordinary;std::optional<std::array<Paint,8>> cases;};
}
namespace altroo::text_color {
struct ColorMarkerProps : facebook::react::ViewProps {
 std::shared_ptr<const ColorBinding> prepared;
 std::shared_ptr<const altroo::text_metrics::Presentation> metrics;
 std::shared_ptr<const altroo::text_fonts::Presentation> fonts;
 std::shared_ptr<const altroo::text_decoration::Binding> decoration;
 std::shared_ptr<const altroo::text_shadow::Binding> shadow;
 folly::dynamic effectProps{};
 void applyDecorationEffect(const folly::dynamic &effect){effectProps=effect;}
};
using MarkerProps=ColorMarkerProps;
#ifdef ANDROID
struct EffectPayload {
 std::optional<folly::dynamic> paint;
 const folly::dynamic *get_ptr(std::string_view) const { return paint ? &*paint : nullptr; }
 folly::dynamic &operator[](std::string_view) { return paint ? *paint : paint.emplace(); }
};
}
namespace facebook::react {
struct TextEffectProps : ViewProps {
 altroo::text_color::EffectPayload effectProps;
 std::shared_ptr<const altroo::text_color::ColorMarkerProps> marker;
};
}
namespace altroo::text_color {
inline const facebook::react::TextEffectProps *stockMarker(const facebook::react::ShadowNode &node) {
 const auto *props=dynamic_cast<const facebook::react::TextEffectProps *>(node.getProps().get());
 return props && props->marker ? props : nullptr;
}
inline std::shared_ptr<const ColorMarkerProps> prepareStockMarker(
    const facebook::react::ShadowNode &, const facebook::react::TextEffectProps &stock) {
 return stock.marker;
}
#endif
struct ColorMarkerShadowNode : facebook::react::ConcreteViewShadowNode<facebook::react::AltrooTextColorMarkerName,MarkerProps> {
 using ConcreteViewShadowNode::ConcreteViewShadowNode;
 static facebook::react::ShadowNodeTraits BaseTraits(){return {};}
};
}
`,
  'adapter/react/renderer/attributedstring/TextAttributes.h':
    '#pragma once\n#include "Framework.h"\n',
  'adapter/react/renderer/graphics/Float.h': String.raw`#pragma once
#include "Framework.h"
`,
  'adapter/react/renderer/components/text/ParagraphShadowNode.h': String.raw`#pragma once
#include "Framework.h"
`,
  'adapter/react/renderer/components/text/TextEffectShadowNode.h':
    '#pragma once\n#include "Framework.h"\n',
  'adapter/react/renderer/components/text/TextShadowNode.h': String.raw`#pragma once
#include "Framework.h"
`,
  'adapter/react/renderer/core/ShadowNode.h': String.raw`#pragma once
#include "Framework.h"
`,
  // language=TEXT
  'adapter/react/renderer/components/root/RootShadowNode.h': String.raw`#pragma once
#include "Framework.h"
`,
  // language=TEXT
  'adapter/react/renderer/components/view/ViewShadowNode.h': String.raw`#pragma once
#include "Framework.h"
`,
  'adapter/react/renderer/components/AltrooMuiNativeHostSpec/ShadowNodes.h': String.raw`#pragma once
#include "Framework.h"
`,
  // C++ is compiled below; this is not a JavaScript code fragment.
  // language=TEXT
  'ParentControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Exact current production resolver with bounded RN/COW/typed-props doubles.
// No native RN/Yoga execution, scrolling, RTL or platform state transport proof.
#include "PrelayoutResolver.h"
#include <iostream>
#include <limits>
using namespace facebook::react;
using namespace altroo::prelayout;
using Owned=altroo::owned_transport_proof::OwnedProps;
using Node=std::shared_ptr<const ShadowNode>;
int assertions=0;
void check(bool value,const char *message){++assertions;if(!value)throw std::runtime_error(message);}
template<class N>std::shared_ptr<N> node(Tag tag,Props::Shared props,std::vector<Node> children={}){
 auto family=std::make_shared<ShadowNodeFamily>();family->tag=tag;family->surface=1;family->handle=N::Handle();
 family->clone=[](const ShadowNode&old,const ShadowNodeFragment&fragment){return std::make_shared<N>(old,fragment);};
 auto list=std::make_shared<const std::vector<Node>>(std::move(children));
 return std::make_shared<N>(ShadowNodeFragment{.props=props,.children=list},family,N::BaseTraits());
}
auto target(Tag tag){
 auto normal=std::make_shared<ViewProps>(),last=std::make_shared<ViewProps>();
 normal->yogaStyle.setPadding(facebook::yoga::Edge::Bottom,facebook::yoga::StyleLength::points(16));
 last->yogaStyle.setPadding(facebook::yoga::Edge::Bottom,facebook::yoga::StyleLength::points(24));
 normal->seal();last->seal();
 auto prepared=std::make_shared<altroo::owned_transport_proof::Prepared>();prepared->candidates={normal,last};
 auto props=std::make_shared<Owned>();props->prepared=prepared;props->yogaStyle=normal->yogaStyle;
 return node<AltrooStructuralViewShadowNode>(tag,props);
}
auto structuralTarget(Tag tag,std::size_t count=8){
 auto prepared=std::make_shared<altroo::owned_transport_proof::Prepared>();
 prepared->candidates.cases.resize(count);
 for(std::uint8_t facts=0;facts<count;++facts){
  auto value=std::make_shared<ViewProps>();
  value->yogaStyle.setPadding(facebook::yoga::Edge::Bottom,facebook::yoga::StyleLength::points(100+facts));
  value->seal();prepared->candidates.cases[facts]=value;
 }
 auto ordinary=std::make_shared<ViewProps>();ordinary->yogaStyle.setPadding(facebook::yoga::Edge::Bottom,facebook::yoga::StyleLength::points(77));ordinary->seal();prepared->unselected=ordinary;
 prepared->candidates.normal=prepared->candidates.cases[0];prepared->candidates.last=prepared->candidates.cases[1];
 auto props=std::make_shared<Owned>();props->prepared=prepared;props->yogaStyle=prepared->candidates.normal->yogaStyle;
 return node<AltrooStructuralViewShadowNode>(tag,props);
}
auto root(std::vector<Node> children){return node<RootShadowNode>(1,std::make_shared<ViewProps>(),std::move(children));}
template<class N>auto parent(std::vector<Node> children){return node<N>(10,std::make_shared<ViewProps>(),std::move(children));}
template<class Fn>void rejectWithoutClone(Fn fn,const char *message){
 cloneCalls=0;bool failed=false;try{fn();}catch(const std::exception&){failed=true;}
 check(failed,message);check(cloneCalls==0,"rejection precedes every clone");
}
int main(){try{
 auto a=target(2),b=target(3);auto content=parent<AndroidHorizontalScrollContentViewShadowNode>({a,b});
 auto state=std::make_shared<const ScrollViewState>();content->scrollState=state;auto input=root({content});input->sealRecursive();
 cloneCalls=0;rejectParsing=true;
#ifdef ANDROID
 // Source-backed regression: ordinary Android horizontal ScrollView's content parent.
 auto result=resolve(input);check(result.root!=input,"Android horizontal content parent must be admitted");
 check(result.decisions.size()==2&&!result.decisions[0].lastChild&&result.decisions[1].lastChild,"ordered normal/last choice");
 check(result.decisions[0].bottom==16&&result.decisions[1].bottom==24,"ordinary candidate values retained");
 check(result.counts.participatingParents==1&&result.counts.siblingChecks==2,"one exact sibling-region validation");
 check(result.counts.requestedClones==3&&cloneCalls==3,"COW only last target and its two ancestors");
 auto next=result.root->getChildren()[0];
 check(next->getComponentHandle()==content->getComponentHandle()&&next->getTag()==10&&next->getSurfaceId()==1,"canonical parent handle/tag/surface retained");
 check(next->getFamilyShared()==content->getFamilyShared(),"exact parent family retained");
 check(next->scrollState==state&&state->contentRevision==7,"ScrollViewState ownership retained without mutation");
 check(next->getProps()==content->getProps(),"unchanged scroll parent props shared");
 check(next->getChildren()[0]==a&&next->getChildren()[1]!=b,"only changed owned child copied");
 check(!b->getConcreteProps().selectedLast&&content->getChildren()[1]==b,"sealed input remains original normal branch");
 auto replay=resolve(result.root);check(replay.root==result.root&&replay.counts.requestedClones==0,"idempotent resolved tree has no clones");
 auto zeroProps=std::make_shared<ViewProps>();zeroProps->yogaStyle.width=0;zeroProps->yogaStyle.height=0;zeroProps->yogaStyle.hidden=true;
 auto zero=node<ViewShadowNode>(4,zeroProps);auto reordered=parent<AndroidHorizontalScrollContentViewShadowNode>({a,next->getChildren()[1],zero});
 reordered->scrollState=state;auto withZero=resolve(root({reordered}));
 check(withZero.decisions.size()==2&&!withZero.decisions[1].lastChild&&withZero.decisions[1].bottom==16,"zero/hidden ordinary View still participates by source order");
 check(withZero.root->getChildren()[0]->scrollState==state,"ordinary sibling change retains scroll state");
 auto reversed=resolve(root({parent<AndroidHorizontalScrollContentViewShadowNode>({b,a})}));
 check(!reversed.decisions[0].lastChild&&reversed.decisions[1].lastChild&&reversed.decisions[1].tag==2,"order uses candidate children, never React counts");
#else
 rejectWithoutClone([&]{resolve(input);},"Android-only parent remains rejected on iOS/other platforms");
#endif
 check(detail::controlledView(*a),"owned sibling admission retained");
 check(!detail::controlledView(*content),"horizontal content node is never admitted as an immediate View sibling");
 for(auto build:{0,1,2}){
  if(build==0)rejectWithoutClone([&]{resolve(root({parent<ScrollViewShadowNode>({target(20)})}));},"ScrollView parent is unsupported");
  if(build==1)rejectWithoutClone([&]{resolve(root({parent<TextShadowNode>({target(20)})}));},"Text parent is unsupported");
  if(build==2)rejectWithoutClone([&]{resolve(root({parent<ArbitraryViewKindShadowNode>({target(20)})}));},"arbitrary View-kind parent remains unsupported");
 }
 rejectWithoutClone([&]{resolve(root({parent<SameNameWrongHandle>({target(20)})}));},"matching component name text without canonical handle remains unsupported");
 check(!resolve(root({parent<ViewShadowNode>({target(20),node<AndroidHorizontalScrollContentViewShadowNode>(30,std::make_shared<ViewProps>())})})).decisions.front().lastChild,"ordinary View-kind content sibling counts without becoming controlled View");
 rejectWithoutClone([&]{resolve(root({parent<AndroidHorizontalScrollContentViewShadowNode>({target(20),node<TextShadowNode>(30,std::make_shared<ViewProps>())})}));},"Text sibling remains unsupported under horizontal parent");
 #ifdef ANDROID
 check(!resolve(root({parent<AndroidHorizontalScrollContentViewShadowNode>({target(20),node<AndroidHorizontalScrollContentViewShadowNode>(30,std::make_shared<ViewProps>())})})).decisions.front().lastChild,"View-kind nested content sibling counts under admitted Android parent");
#else
 rejectWithoutClone([&]{resolve(root({parent<AndroidHorizontalScrollContentViewShadowNode>({target(20),node<AndroidHorizontalScrollContentViewShadowNode>(30,std::make_shared<ViewProps>())})}));},"Android-only parent still rejected on iOS");
#endif
 // Existing safe parents and COW identity paths remain eligible.
 for(auto kind:{0,1}){
  auto child=target(40);auto tree=kind==0?root({child}):root({parent<ViewShadowNode>({child})});auto result=resolve(tree);
  check(result.decisions.size()==1&&result.decisions[0].lastChild&&result.decisions[0].bottom==24,"existing Root/View parent selection preserved");
 }
 auto duplicate=target(20);
 rejectWithoutClone([&]{resolve(root({parent<ViewShadowNode>({duplicate,duplicate})}));},"duplicate candidate family/tag rejected before clone");
 auto foreign=target(20);auto mutableFamily=std::const_pointer_cast<ShadowNodeFamily>(foreign->family);mutableFamily->surface=2;
 rejectWithoutClone([&]{resolve(root({parent<ViewShadowNode>({foreign})}));},"cross-surface candidate remains rejected");
 auto broken=target(20);// clone callback override is deliberately model-only.
 auto brokenFamily=std::const_pointer_cast<ShadowNodeFamily>(broken->family);
 brokenFamily->clone=[](const ShadowNode&old,const ShadowNodeFragment&fragment){auto wrong=std::make_shared<ViewShadowNode>(old,fragment);auto family=std::make_shared<ShadowNodeFamily>(*old.family);family->handle=ViewShadowNode::Handle();wrong->family=family;return wrong;};
 bool badClone=false;try{resolve(root({broken}));}catch(const std::logic_error&){badClone=true;}check(badClone,"existing identity check rejects wrong clone descriptor");
 // Exercise the exact production selector over mixed semantic host types.
 auto first=structuralTarget(60),second=structuralTarget(61);
 auto singleton=resolve(root({first}));
 check(singleton.decisions.front().bottom==107,"singleton is last-child and both first/last of View type");
 auto pair=resolve(root({first,second}));
 check(pair.decisions[0].bottom==102&&pair.decisions[1].bottom==105,"first/last View cases selected before layout");
 auto retainedFirst=pair.root->getChildren()[0],retainedSecond=pair.root->getChildren()[1];
 auto reorder=resolve(root({retainedSecond,retainedFirst}));
 check(reorder.decisions[0].bottom==102&&reorder.decisions[1].bottom==105,"memoized reordered nodes use incoming order");
 check(reorder.root->getChildren()[0]->getFamilyShared()==second->getFamilyShared(),"reorder preserves exact native family");
 auto boundary=node<ViewShadowNode>(62,std::make_shared<ViewProps>());
 auto tail=node<ViewShadowNode>(63,std::make_shared<ViewProps>());
 auto bounded=resolve(root({boundary,reorder.root->getChildren()[0],reorder.root->getChildren()[1],tail}));
 check(bounded.decisions[0].bottom==100&&bounded.decisions[1].bottom==100,"real View bounds suppress both of-type endpoints");
 auto other=node<ArbitraryViewKindShadowNode>(64,std::make_shared<ViewProps>());
 auto mixed=resolve(root({other,first,node<ArbitraryViewKindShadowNode>(65,std::make_shared<ViewProps>())}));
 check(mixed.decisions.front().bottom==106&&!mixed.decisions.front().lastChild,"foreign View-kind siblings affect last-child but preserve singleton View type");
 check(resolve(reorder.root).root==reorder.root,"resolved structural tree is idempotent");
 auto nativeContainer=resolve(root({parent<ArbitraryViewKindShadowNode>({first})}));
 check(nativeContainer.decisions.front().bottom==107,"structural cases admit truthful ordinary native View-kind parents");
 auto fallback=resolve(root({parent<TextShadowNode>({retainedFirst})}));
 check(fallback.decisions.front().bottom==77,"non-host parent restores genuine ordinary presentation instead of case0");
 check(resolve(fallback.root).root==fallback.root,"ordinary fallback is idempotent");
 // Parent facts require the exact source-owned immediate native parent.
 const auto pseudo=[](Tag tag){auto n=structuralTarget(tag);auto p=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(n->getConcreteProps().prepared);p->parentSelector=true;p->owner="panel";auto props=std::const_pointer_cast<Owned>(std::static_pointer_cast<const Owned>(n->getProps()));props->nativeId="altroo:accordion-before:v1:";return n;};
 const auto panel=[](Tag tag,std::vector<Node>children,std::string owner="panel"){auto n=structuralTarget(tag);auto p=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(n->getConcreteProps().prepared);p->owner=std::move(owner);n->children=std::make_shared<const std::vector<Node>>(std::move(children));return n;};
 auto ornamentA=pseudo(81),ornamentB=pseudo(83);
 auto panelA=panel(80,{ornamentA}),panelB=panel(82,{ornamentB});
 auto projected=resolve(root({panelA,panelB}));
 check(projected.decisions[1].bottom==102&&projected.decisions[3].bottom==105,"pseudo case uses first/last facts of its source-owned parent");
 auto moved=resolve(root({projected.root->getChildren()[1],projected.root->getChildren()[0]}));
 check(moved.decisions[1].bottom==102&&moved.decisions[3].bottom==105,"retained pseudo updates on parent reorder without JS repaint");
 auto acceptedPseudo=moved.root->getChildren()[1]->getChildren()[0];
 check(acceptedPseudo->getFamilyShared()==ornamentA->getFamilyShared(),"pseudo COW preserves exact native family");
 auto realChild=structuralTarget(85);auto internal=pseudo(86);
 auto logical=resolve(root({panel(84,{realChild,internal})}));
 check(logical.decisions[1].bottom==107,"owned source ornament is excluded from logical sibling order");
 auto forgedProps=std::make_shared<ViewProps>();forgedProps->nativeId="altroo:accordion-before:v1:";
 auto forged=resolve(root({panel(87,{structuralTarget(88),node<ViewShadowNode>(89,forgedProps)})}));
 check(forged.decisions[1].bottom==102,"ordinary nativeID cannot impersonate owned pseudo projection");
 auto wrapped=resolve(root({panel(90,{node<ViewShadowNode>(91,std::make_shared<ViewProps>(),{pseudo(92)})})}));
 check(wrapped.decisions.back().bottom==77,"intervening View cannot supply source root position");
 auto mismatched=resolve(root({panel(93,{pseudo(94)},"another-owner")}));
 check(mismatched.decisions.back().bottom==77,"different source owner keeps ordinary pseudo presentation");
 auto nestedPseudo=pseudo(96);nestedPseudo->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{pseudo(97)});
 auto nested=resolve(root({panel(95,{nestedPseudo})}));
 check(nested.decisions.back().bottom==77,"a pseudo cannot impersonate its source parent");
 auto unsupported=resolve(root({pseudo(98)}));
 check(unsupported.decisions.front().bottom==77,"root/projection parent retains ordinary pseudo presentation");
 // Only an admitted physical owner supplies directions to a prepared child.
 using Direction=facebook::yoga::Direction;
 const auto directionChild=[](Tag tag){
  auto child=structuralTarget(tag,2);auto props=std::const_pointer_cast<Owned>(std::static_pointer_cast<const Owned>(child->getProps()));
  auto prepared=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(props->prepared);
  prepared->owner="direction-panel";prepared->programme=altroo::owned_transport_proof::Programme::InheritedDirection;
  props->selectedCase=2;props->yogaStyle=prepared->unselected->yogaStyle;
  return child;
 };
 const auto directionOwner=[&](Tag tag,std::vector<Node> children){
  auto owner=panel(tag,std::move(children),"direction-panel");
  auto prepared=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(owner->getConcreteProps().prepared);
  prepared->directionSource=true;
  for(std::uint8_t index=0;index<8;++index)
   std::const_pointer_cast<ViewProps>(prepared->candidates.at(index))->yogaStyle.localDirection=index&2?Direction::RTL:Direction::LTR;
  std::const_pointer_cast<ViewProps>(prepared->unselected)->yogaStyle.localDirection=Direction::LTR;
  return owner;
 };
 const auto chosenDirectionCase=[](const Node &child){return static_cast<const AltrooStructuralViewShadowNode&>(*child).getConcreteProps().selectedCase;};
 auto direct=directionChild(1101);
 auto inherited=directionChild(1102);
 auto explicitProps=std::make_shared<ViewProps>();explicitProps->yogaStyle.localDirection=Direction::LTR;
 auto explicitView=node<ViewShadowNode>(1103,explicitProps,{inherited});
 auto inactive=directionChild(1104);
 auto portalDirection=node<PortalCanvas>(1105,std::make_shared<ViewProps>(),{inactive});
 auto directionTree=root({directionOwner(1100,{direct,explicitView,portalDirection})});
 directionTree->sealRecursive();
 auto rtl=resolve(directionTree);
 auto activeRoot=rtl.root->getChildren().front();
 check(chosenDirectionCase(activeRoot->getChildren()[0])==1,"direct child follows selected ancestor RTL");
 check(chosenDirectionCase(activeRoot->getChildren()[1]->getChildren()[0])==0,"physical LTR override wins for descendants");
 check(chosenDirectionCase(activeRoot->getChildren()[2]->getChildren()[0])==2,"physical portal boundary preserves ordinary props");
 check(resolve(rtl.root).root==rtl.root,"stable inherited direction produces no new clones");
 auto reparented=resolve(root({activeRoot->getChildren()[0]}));
 check(chosenDirectionCase(reparented.root->getChildren()[0])==2,"detached prepared descendant restores ordinary props");
 auto sibling=node<ViewShadowNode>(1106,std::make_shared<ViewProps>());
 auto ltr=resolve(root({sibling,activeRoot}));
 check(chosenDirectionCase(ltr.root->getChildren()[1]->getChildren()[0])==0,"retained child restores LTR when its owner changes case");
 // Candidate-bound peer matching and explicitly observed fallback are separate.
 const auto peer=[](auto n,std::string key,std::string css,bool expanded,bool eligible){
  auto p=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(n->getConcreteProps().prepared);
  p->peer=std::make_shared<const altroo::owned_transport_proof::PeerIdentity>(altroo::owned_transport_proof::PeerIdentity{expanded,{{std::move(key),std::move(css),eligible}}});return n;
 };
 const auto adjacent=[&](std::optional<altroo::owned_transport_proof::PeerObservation> observation=std::nullopt){
  auto decoration=structuralTarget(204,16);auto d=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(decoration->getConcreteProps().prepared);
  d->parentSelector=true;d->owner="panel";d->observation=observation;
  std::const_pointer_cast<Owned>(std::static_pointer_cast<const Owned>(decoration->getProps()))->nativeId="altroo:accordion-before:v1:";
  return peer(panel(202,{decoration}),"css","same-class",true,true);
 };
 auto previousPeer=peer(panel(201,{},"previous"),"css","same-class",true,false);
 auto matching=resolve(root({previousPeer,adjacent()}));
 check(matching.decisions.back().bottom==113,"matching native peers select adjacency bit before layout");
 auto different=peer(panel(201,{},"previous"),"css","different-class",true,false);
 check(resolve(root({different,adjacent()})).decisions.back().bottom==105,"different emitted CSS does not match even when expanded");
 auto prefix=peer(panel(201,{},"previous"),"other-prefix","same-class",true,false);
 check(resolve(root({prefix,adjacent()})).decisions.back().bottom==105,"same CSS with a different cache prefix stays distinct");
 auto collapsed=peer(panel(201,{},"previous"),"css","same-class",false,false);
 check(resolve(root({collapsed,adjacent({{1,202,1,201,true}})})).decisions.back().bottom==105,"fresh native collapsed state overrides a stale observed true");
 auto raw=node<ViewShadowNode>(203,std::make_shared<ViewProps>());
 check(resolve(root({previousPeer,raw,adjacent({{1,202,1,201,true}})})).decisions.back().bottom==105,"new raw boundary invalidates prior peer observation while preserving positional bits");
 check(resolve(root({previousPeer,adjacent({{1,202,1,203,false}})})).decisions.back().bottom==113,"boundary removal uses matching current native peers immediately");
 check(resolve(root({raw,adjacent({{1,202,1,203,true}})})).decisions.back().bottom==113,"unknown identity can retain its exact matched JS observation as fallback");
 check(resolve(root({raw,adjacent({{1,202,1,203,false}})})).decisions.back().bottom==105,"later observed mismatch converges without inferring CSS from paint");
 check(resolve(root({raw,adjacent({{2,202,1,203,true}})})).decisions.back().bottom==105,"observation from another surface is rejected");
 check(resolve(root({raw,adjacent({{1,999,1,203,true}})})).decisions.back().bottom==105,"observation for another source subject is rejected");
 check(resolve(root({parent<ViewShadowNode>({raw,adjacent({{1,202,1,203,true}})})})).decisions.back().bottom==105,"reparented peer observation is rejected");
 check(resolve(root({adjacent({{1,202,1,0,true}})})).decisions.back().bottom==107,"first child has no expanded predecessor even with contradictory observation");



 // Fresh known absence overrides a formerly positive JS observation.
 check(resolve(root({previousPeer,peer(adjacent({{1,202,1,201,true}}),"css","same-class",false,true)})).decisions.back().bottom==105,"collapsed current peer overrides observed true");
 check(resolve(root({previousPeer,peer(adjacent({{1,202,1,201,true}}),"css","same-class",true,false)})).decisions.back().bottom==105,"ineligible current source token overrides observed true");
 auto emptyPeer=panel(201,{},"previous");
 std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(emptyPeer->getConcreteProps().prepared)->peer=std::make_shared<const altroo::owned_transport_proof::PeerIdentity>(altroo::owned_transport_proof::PeerIdentity{true,{}});
 check(resolve(root({emptyPeer,adjacent({{1,202,1,201,true}})})).decisions.back().bottom==105,"known empty CSS identity overrides observed true");
 auto unknownPeer=panel(201,{},"previous");
 check(resolve(root({unknownPeer,adjacent({{1,202,1,201,true}})})).decisions.back().bottom==113,"null CSS identity retains its bound JS fallback");
 auto wrongOwner=adjacent();
 std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(wrongOwner->getConcreteProps().prepared)->owner="different";
 check(resolve(root({previousPeer,wrongOwner})).decisions.back().bottom==77,"sixteen-case mismatched owner selects ordinary index16 instead of case8");
 auto generatedProps=std::make_shared<ViewProps>();generatedProps->nativeId="altroo:generated-paragraph:v1:peer";
 auto generatedPeer=node<ParagraphShadowNode>(205,generatedProps,{node<RawTextShadowNode>(206,std::make_shared<Props>())});
 check(resolve(root({previousPeer,generatedPeer,adjacent()})).decisions.back().bottom==113,"generated literal paragraphs do not interrupt logical peer adjacency");
 auto explicitPeer=node<ParagraphShadowNode>(205,std::make_shared<ViewProps>(),{node<RawTextShadowNode>(206,std::make_shared<Props>())});
 check(resolve(root({previousPeer,explicitPeer,adjacent()})).decisions.back().bottom==105,"an explicit Paragraph interrupts source peer adjacency");
 check(resolve(root({previousPeer,pseudo(205),adjacent()})).decisions.back().bottom==113,"private projected ornaments do not interrupt source peer adjacency");
 check(rawParses==0,"selection never evaluates raw conversion/callbacks");
 std::cout<<"{\"assertions\":"<<assertions<<",\"platform\":\""
#ifdef ANDROID
 <<"android"
#else
 <<"ios-or-other"
#endif
 <<"\",\"nativeExecution\":false}\n";
return 0;
}catch(const std::exception&e){std::cerr<<"source-backed failure: "<<e.what()<<'\n';return 1;}}
`,
  // language=TEXT
  'GeneratedParagraphControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Exact production resolver, finite framework doubles only. No native layout/topology proof.
#include "GeneratedParagraphOrigin.h"
#define main preservedParentControls
#include "ParentControls.cpp"
#undef main
using altroo::generated_text_origin::ParagraphRole;
using altroo::generated_text_origin::classifyParagraph;
const std::string prefix="altroo:generated-paragraph:v1:";
auto propsWithID(std::string id){auto p=std::make_shared<ViewProps>();p->nativeId=std::move(id);return p;}
auto raw(Tag tag){return node<RawTextShadowNode>(tag,std::make_shared<Props>());}
auto paragraph(Tag tag,std::string id,std::vector<Node> children){return node<ParagraphShadowNode>(tag,propsWithID(std::move(id)),std::move(children));}
auto generated(Tag tag,Tag child){return paragraph(tag,prefix+"_r_0_",{raw(child)});}
auto region(std::vector<Node> children){return root({parent<ViewShadowNode>(std::move(children))});}
void decision(const Result&r,std::size_t index,Tag tag,bool last){check(r.decisions.at(index).tag==tag,"candidate traversal retains decision identity");check(r.decisions[index].lastChild==last,"logical last choice follows actual classified children");check(r.decisions[index].bottom==(last?24:16),"typed normal/last props selected");}
int preservedGeneratedControls(){try{
 if(preservedParentControls()!=0)return 1;
 const int before=assertions;
 auto a=target(2),b=target(3);auto g=generated(4,5),h=generated(6,7);
 auto input=region({a,g,b,h});input->sealRecursive();cloneCalls=0;
 auto result=resolve(input);decision(result,0,2,false);decision(result,1,3,true);
 check(result.counts.participatingParents==1&&result.counts.siblingChecks==4,"one full classification per participating parent");
 auto children=result.root->getChildren()[0]->getChildren();
 check(children.size()==4&&children[0]==a&&children[1]==g&&children[3]==h,"physical children and order are not projected away");
 check(children[2]->getFamilyShared()==b->getFamilyShared(),"selected target family stays exact");
 check(children[2]->getTag()==b->getTag()&&children[2]->getSurfaceId()==1,"selected tag and surface stay exact");
 check(g->getProps()->nativeId==prefix+"_r_0_"&&g->getChildren()[0]->getComponentHandle()==RawTextComponentName,"stock paragraph props and canonical Raw child remain shared");
 check(!b->getConcreteProps().selectedLast,"sealed input branch was not mutated");
 auto replay=resolve(result.root);check(replay.root==result.root&&replay.counts.requestedClones==0,"resolved candidate idempotence");
 auto explicitText=paragraph(8,"consumer-text",{});auto blocked=resolve(region({a,g,explicitText,h}));decision(blocked,0,2,false);
 auto beforeTarget=resolve(region({explicitText,g,a,h}));decision(beforeTarget,0,2,true);
 auto zero=std::make_shared<ViewProps>();zero->yogaStyle.hidden=true;zero->yogaStyle.width=zero->yogaStyle.height=0;
 auto explicitZero=paragraph(8,"",{});explicitZero->props=zero;auto zeroAfter=resolve(region({a,explicitZero,g}));decision(zeroAfter,0,2,false);
 auto plainZero=node<ViewShadowNode>(8,zero);auto zeroView=resolve(region({a,plainZero,g}));decision(zeroView,0,2,false);
 auto ordinaryView=node<ViewShadowNode>(8,propsWithID("consumer:generated-like"));decision(resolve(region({a,ordinaryView,g})),0,2,false);
 auto reverse=resolve(region({b,g,a,h}));decision(reverse,0,3,false);decision(reverse,1,2,true);
 auto nestedView=node<ViewShadowNode>(9,std::make_shared<ViewProps>());auto explicitComplex=paragraph(8,"explicit",{nestedView});decision(resolve(region({a,explicitComplex})),0,2,false);
 auto secondParent=node<ViewShadowNode>(11,std::make_shared<ViewProps>(),{target(12),generated(13,14)});auto multi=resolve(root({parent<ViewShadowNode>({a,g}),secondParent}));
 check(multi.counts.participatingParents==2&&multi.counts.siblingChecks==4,"parents have independent cached plans");decision(multi,0,2,true);decision(multi,1,12,true);
 for(const auto &id:std::vector<std::string>{"altroo:generated-paragraph:","altroo:generated-paragraph:v2:x",prefix,prefix+std::string(1025,'x')})
  rejectWithoutClone([&]{resolve(region({a,paragraph(4,id,{raw(5)})}));},"malformed reserved marker fails closed before clones");
 auto largest=paragraph(4,prefix+std::string(1024,'x'),{raw(5)});decision(resolve(region({a,largest})),0,2,true);
 auto exotic=paragraph(4,prefix+"opaque:useId_suffix-1",{raw(5),raw(6)});decision(resolve(region({a,exotic})),0,2,true);
 rejectWithoutClone([&]{resolve(region({a,node<ViewShadowNode>(4,propsWithID(prefix+"x"))}));},"reserved marker on View is not accepted");
 auto reservedOwned=target(4);auto reservedOwnedProps=std::make_shared<Owned>(reservedOwned->getConcreteProps());reservedOwnedProps->nativeId=prefix+"x";reservedOwned->props=reservedOwnedProps;
 rejectWithoutClone([&]{resolve(region({a,reservedOwned}));},"reserved marker on owned class is not accepted");
 rejectWithoutClone([&]{resolve(region({a,node<FakeParagraph>(4,propsWithID(prefix+"x"),{raw(5)})}));},"same display name with noncanonical handle is rejected");
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{})}));},"empty generated run must be elided by System");
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{nullptr})}));},"null Raw child rejected");
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{node<ViewShadowNode>(5,std::make_shared<ViewProps>())})}));},"generated inline View child rejected");
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{paragraph(5,"",{raw(6)})})}));},"generated nested Text child rejected");
 auto nestedRaw=node<RawTextShadowNode>(5,std::make_shared<Props>(),{raw(6)});
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{nestedRaw})}));},"Raw leaf cannot have children");
 auto rawMarked=node<RawTextShadowNode>(5,propsWithID(prefix+"x"));
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{rawMarked})}));},"reserved origin cannot be placed on Raw leaf");
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{node<RawTextShadowNode>(5,nullptr)})}));},"missing Raw props rejected");
 rejectWithoutClone([&]{resolve(region({a,raw(4)}));},"unwrapped Raw sibling remains unsupported");
 rejectWithoutClone([&]{classifyParagraph(*paragraph(4,prefix+"x",{raw(5),raw(6)}),1);},"paragraph leaf budget is bounded");
 check(classifyParagraph(*explicitText,0)==ParagraphRole::ExplicitElement,"explicit Paragraph does not inherit generated shape restriction");
 check(classifyParagraph(*ordinaryView,0)==ParagraphRole::NotParagraph,"ordinary nativeID does not acquire reserved policy");
 auto duplicateRaw=raw(5);rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{duplicateRaw,duplicateRaw})}));},"whole-tree duplicate family preflight remains active");
 auto foreignRaw=raw(5);std::const_pointer_cast<ShadowNodeFamily>(foreignRaw->family)->surface=2;
 rejectWithoutClone([&]{resolve(region({a,paragraph(4,prefix+"x",{foreignRaw})}));},"whole-tree cross-surface preflight remains active");
 // A changed first region must not clone before another region's bad marker rejects.
 auto badParent=node<ViewShadowNode>(11,std::make_shared<ViewProps>(),{target(12),paragraph(13,prefix,{raw(14)})});
 rejectWithoutClone([&]{resolve(root({parent<ViewShadowNode>({a,g}),badParent}));},"entire plan validates before any COW");
 auto stable=region({target(2),generated(3,4)});stable->sealRecursive();auto oldChild=stable->getChildren()[0]->getChildren()[0];cloneCalls=0;failCloneAt=2;bool thrown=false;
 try{resolve(stable);}catch(const std::bad_alloc&){thrown=true;}failCloneAt=0;
 check(thrown,"clone failure propagates");check(stable->getChildren()[0]->getChildren()[0]==oldChild,"failed COW never installs partial root");
 check(!static_cast<const AltrooStructuralViewShadowNode&>(*oldChild).getConcreteProps().selectedLast,"failed COW cannot mutate old props");
 for(int n:{32,64,128}){
  std::vector<Node> siblings;for(int i=0;i<n;i++){siblings.push_back(target(100+i*3));siblings.push_back(generated(101+i*3,102+i*3));}
  auto tree=region(std::move(siblings));observedChildEntries=0;auto value=resolve(tree);
  check(value.counts.siblingChecks==std::size_t(2*n),"exact once-parent sibling count is linear");
  check(value.decisions.size()==std::size_t(n)&&value.decisions.back().lastChild,"many targets share one classification result");
  check(observedChildEntries<=std::size_t(12*n+16),"finite traversal-entry count excludes quadratic suffix scans");
 }
 std::vector<Node> manyLeaves(10000,raw(5));auto bigA=paragraph(4,prefix+"a",manyLeaves);auto bigB=paragraph(6,prefix+"b",manyLeaves);
 cloneCalls=0;bool budgetFailure=false;try{resolve(region({a,bigA,bigB}));}catch(const std::invalid_argument&e){budgetFailure=std::string(e.what()).find("bounded Core RawText")!=std::string::npos;}
 check(budgetFailure,"all generated siblings share a finite raw-leaf classification budget");check(cloneCalls==0,"classification budget failure precedes COW");
 check(rawParses==0,"no raw conversion callback is evaluated by projection");
 std::cout<<"{\"generatedAssertions\":"<<assertions-before<<",\"totalAssertions\":"<<assertions<<",\"nativeExecution\":false}\n";
return 0;
}catch(const std::exception&e){std::cerr<<"generated paragraph failure: "<<e.what()<<'\n';return 1;}}
`,

  // language=TEXT
  'SiblingControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Exact production resolver with finite family/props/COW doubles, not RN layout.
#include "GeneratedParagraphControls.cpp"
#ifdef ANDROID
using PlatformInput=AndroidTextInputShadowNode;
using OtherPlatformInput=TextInputShadowNode;
#else
using PlatformInput=TextInputShadowNode;
using OtherPlatformInput=AndroidTextInputShadowNode;
#endif
template<class S>void ordinarySiblingControls(){
 auto a=target(2);auto tree=region({a});tree->sealRecursive();auto alone=resolve(tree);decision(alone,0,2,true);
 auto selected=alone.root->getChildren()[0]->getChildren()[0];
 auto owner=selected->getFamilyShared();auto sibling=node<S>(8,std::make_shared<ViewProps>());
 auto appended=region({selected,sibling});appended->sealRecursive();auto ordinary=resolve(appended);decision(ordinary,0,2,false);
 auto current=ordinary.root->getChildren()[0]->getChildren()[0];
 check(current->getFamilyShared()==owner&&current->getTag()==2,"adding native sibling retains owned target family/tag");
 check(ordinary.root->getChildren()[0]->getChildren()[1]==sibling,"native sibling props/state/children remain shared");
 check(ordinary.counts.targets==1&&ordinary.counts.participatingParents==1&&ordinary.counts.siblingChecks==2,"core sibling is counted but never becomes target");
 check(ordinary.counts.requestedClones==3,"only selected target and changed ancestry cloned");
 auto restored=resolve(region({current}));decision(restored,0,2,true);
 check(restored.root->getChildren()[0]->getChildren()[0]->getFamilyShared()==owner,"removal restores last candidate without re-rendering target");
 decision(resolve(region({sibling,current})),0,2,true);
 auto b=target(3);auto ordered=resolve(region({a,sibling,b}));decision(ordered,0,2,false);decision(ordered,1,3,true);
 auto reordered=resolve(region({b,a,sibling}));decision(reordered,0,3,false);decision(reordered,1,2,false);
 for(int kind=0;kind<4;++kind){
  auto p=std::make_shared<ViewProps>();p->yogaStyle.width=(kind&1)?0:40;p->yogaStyle.height=(kind&1)?0:40;p->yogaStyle.hidden=(kind&2)!=0;
  auto value=node<S>(8,p);decision(resolve(region({a,value,generated(9,11)})),0,2,false);
 }
 check(!detail::controlledView(*sibling)&&!detail::controlledParent(*sibling),"sibling policy never widens target or parent policy");
 rejectWithoutClone([&]{resolve(root({parent<S>({a})}));},"new core sibling does not become an eligible parent");
 for(auto id:{prefix+"x",std::string("altroo:generated-paragraph:v2:x")})
  rejectWithoutClone([&]{resolve(region({a,node<S>(8,propsWithID(id))}));},"reserved origin cannot bypass paragraph class restriction");
 rejectWithoutClone([&]{resolve(region({a,sibling,sibling}));},"duplicate core sibling family remains rejected");
 auto sameTag=node<S>(2,std::make_shared<ViewProps>());
 rejectWithoutClone([&]{resolve(region({a,sameTag}));},"distinct sibling family sharing target tag is rejected");
 auto foreign=node<S>(8,std::make_shared<ViewProps>());std::const_pointer_cast<ShadowNodeFamily>(foreign->family)->surface=2;
 rejectWithoutClone([&]{resolve(region({a,foreign}));},"new core sibling never bypasses surface validation");
 auto invalid=node<S>(0,std::make_shared<ViewProps>());
 rejectWithoutClone([&]{resolve(region({a,invalid}));},"invalid core sibling tag rejected");
 auto second=node<ViewShadowNode>(12,std::make_shared<ViewProps>(),{target(13),node<S>(14,propsWithID(prefix+"bad"))});
 rejectWithoutClone([&]{resolve(root({parent<ViewShadowNode>({a}),second}));},"later malformed sibling prevents earlier region COW");
 for(int n:{32,64,128}){
  std::vector<Node> items;for(int i=0;i<n;++i){items.push_back(target(100+2*i));items.push_back(node<S>(101+2*i,std::make_shared<ViewProps>()));}
  observedChildEntries=0;auto value=resolve(region(items));
  check(value.counts.targets==std::size_t(n)&&value.counts.siblingChecks==std::size_t(2*n),"once-parent bounded classification preserved for core hosts");
  check(!value.decisions.back().lastChild,"last core host blocks final owned target");
  check(observedChildEntries<=std::size_t(12*n+16),"new classifier does not add quadratic traversal");
 }
}
int preservedSiblingControls(){try{
 if(preservedGeneratedControls()!=0) {
  return 1;
 }
 const int before=assertions;
 ordinarySiblingControls<ImageShadowNode>();ordinarySiblingControls<ScrollViewShadowNode>();ordinarySiblingControls<PlatformInput>();
 ordinarySiblingControls<InteractiveHost>();ordinarySiblingControls<PickerHost>();ordinarySiblingControls<EditorHost>();ordinarySiblingControls<SvgHost>();ordinarySiblingControls<SvgAndroidHost>();ordinarySiblingControls<ArbitraryViewKindShadowNode>();
 ordinarySiblingControls<ImageLookalike>();ordinarySiblingControls<OtherPlatformInput>();
 auto a=target(2);
 for(int kind=0;kind<9;++kind){
  Node bad;
  switch(kind){
   case 0:bad=node<VirtualHost>(8,std::make_shared<ViewProps>());break;
   case 1:bad=node<VirtualCopyHost>(8,std::make_shared<ViewProps>());break;
   case 2:bad=node<ModalHost>(8,std::make_shared<ViewProps>());break;
   case 3:bad=node<TextShadowNode>(8,std::make_shared<ViewProps>());break;
   case 4:bad=raw(8);break;
   case 5:bad=node<PortalHost>(8,std::make_shared<ViewProps>());break;
   case 6:bad=node<PortalCanvas>(8,std::make_shared<ViewProps>());break;
   case 7:bad=node<AccessoryHost>(8,std::make_shared<ViewProps>());break;
   default:bad=node<LayoutOnly>(8,std::make_shared<ViewProps>());break;
  }
  rejectWithoutClone([&]{resolve(region({a,bad}));},"root/virtual/Portal/non-host sibling rejected before clone");
 }
 auto rootBoundary=node<ViewShadowNode>(8,std::make_shared<ViewProps>());rootBoundary->traits.set(ShadowNodeTraits::Trait::RootNodeKind);
 rejectWithoutClone([&]{resolve(region({a,rootBoundary}));},"RootNodeKind is rejected before a controlled View fast path");
 auto unnamed=node<InteractiveHost>(8,std::make_shared<AltrooMUIInteractiveViewProps>());std::const_pointer_cast<ShadowNodeFamily>(unnamed->family)->handle=nullptr;
 rejectWithoutClone([&]{resolve(region({a,unnamed}));},"null component name fails closed without constructing string_view");
 auto flattened=node<InteractiveHost>(8,std::make_shared<AltrooMUIInteractiveViewProps>());flattened->traits.set(ShadowNodeTraits::Trait::Hidden);
 check(!flattened->getTraits().check(ShadowNodeTraits::Trait::FormsView),"model host has no physical FormsView requirement");
 decision(resolve(region({a,flattened})),0,2,false);
 auto fakeExplicit=node<FakeParagraph>(8,std::make_shared<ViewProps>());decision(resolve(region({a,fakeExplicit})),0,2,false);
 rejectWithoutClone([&]{resolve(region({a,node<FakeParagraph>(8,propsWithID(prefix+"x"),{raw(9)})}));},"reserved noncanonical Paragraph cannot become generated-ignore");
 auto nested=node<ScrollViewShadowNode>(8,std::make_shared<ViewProps>(),{node<ViewShadowNode>(9,std::make_shared<ViewProps>(),{target(12)})});
 auto inside=resolve(region({a,nested}));decision(inside,0,2,false);decision(inside,1,12,true);
 check(inside.counts.participatingParents==2,"real scroll and nested plain View keep separate physical sibling regions");
 auto tooDeep=Node(node<ViewShadowNode>(500,std::make_shared<ViewProps>()));
 for(int i=0;i<130;++i)tooDeep=node<ScrollViewShadowNode>(600+i,std::make_shared<ViewProps>(),{tooDeep});
 rejectWithoutClone([&]{resolve(region({a,tooDeep}));},"new accepted siblings do not bypass full depth budget");
 std::vector<Node> tooMany;for(int i=0;i<20001;++i)tooMany.push_back(node<ImageShadowNode>(100+i,std::make_shared<ViewProps>()));tooMany.insert(tooMany.begin(),a);
 rejectWithoutClone([&]{resolve(region(tooMany));},"new accepted siblings do not bypass sibling budget");
 check(rawParses==0,"no props parser/getter/callback introduced by handle classification");
 std::cout<<"{\"siblingAssertions\":"<<assertions-before<<",\"totalAssertions\":"<<assertions<<",\"nativeExecution\":false}\n";
 return 0;
}catch(const std::exception&e){std::cerr<<"core sibling failure: "<<e.what()<<'\n';return 1;}}
`,
  // language=TEXT
  'ColorControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Source-backed COW/data controls. Stock text layout remains a Release native gate.
#include "SiblingControls.cpp"
using ColorMarker=altroo::text_color::ColorMarkerShadowNode;
auto colorMarker(Tag tag,std::string owner="source",std::string key="palette",SharedColor ordinary=0x0000ffu){
 auto binding=std::make_shared<altroo::text_color::ColorBinding>();binding->owner=std::move(owner);binding->key=std::move(key);binding->ordinary=ordinary;
 auto props=std::make_shared<altroo::text_color::MarkerProps>();props->prepared=binding;
 return node<ColorMarker>(tag,props);
}
auto colorSource(std::vector<Node> children,bool bank=true){
 auto source=structuralTarget(2);auto data=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(source->getConcreteProps().prepared);data->owner="source";
 if(bank){auto colors=std::make_shared<altroo::text_color::ColorBank>();colors->key="palette";colors->ordinary=0x0000ffu;for(int facts=0;facts<8;++facts)colors->colors[facts]=(facts&2)?0xff0000u:0x0000ffu;data->textColors=colors;}
 source->children=std::make_shared<const std::vector<Node>>(std::move(children));return source;
}
auto painted(Tag tag,std::vector<Node> children,SharedColor color=0x0000ffu){auto props=std::make_shared<ViewProps>();props->textAttributes.foregroundColor=color;props->nativeId="consumer-glyph";return node<ParagraphShadowNode>(tag,props,std::move(children));}
const ParagraphShadowNode &paragraphIn(const Result &result){return static_cast<const ParagraphShadowNode&>(*result.root->getChildren()[0]->getChildren()[0]);}
int preservedColorControls(){try{
 if(preservedSiblingControls()!=0)return 1;
 const int before=assertions;auto other=node<ViewShadowNode>(3,std::make_shared<ViewProps>());
 auto glyph=painted(4,{raw(5),colorMarker(6)});auto source=colorSource({glyph});auto input=root({source,other});input->sealRecursive();
 auto selected=resolve(input);auto &first=paragraphIn(selected);
 check(first.getConcreteProps().textAttributes.foregroundColor==0xff0000u,"same candidate first-of-type color selected");
 check(first.getFamilyShared()==glyph->getFamilyShared()&&first.getTag()==4,"actual text family and tag stay exact");
 check(first.getProps()->nativeId=="consumer-glyph","consumer nativeID retained");
 check(first.getChildren()==glyph->getChildren(),"RawText and empty marker remain shared");
 check(glyph->getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"accepted sealed Text props untouched");
 check(selected.decisions[0].bottom==102,"color and geometry use identical selector facts");
 check(selected.counts.requestedClones==3,"only Text, source and Root cloned");
 check(resolve(selected.root).root==selected.root,"selected Text candidate is idempotent");
 auto selectedSource=selected.root->getChildren()[0];auto reordered=resolve(root({other,selectedSource}));
 const auto &last=static_cast<const ParagraphShadowNode&>(*reordered.root->getChildren()[1]->getChildren()[0]);
 check(last.getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"retained core props restore blue after reordering");
 check(last.getFamilyShared()==glyph->getFamilyShared(),"reordering keeps same actual Text family");
 auto authored=painted(4,{raw(5),colorMarker(6,"","",0x0000ffu)});
 check(paragraphIn(resolve(root({colorSource({authored}),other}))).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"same-valued explicit blue never inherits palette");
 auto stale=painted(4,{raw(5),colorMarker(6,"source","old",0x00aa00u)},0xff0000u);
 check(paragraphIn(resolve(root({colorSource({stale}),other}))).getConcreteProps().textAttributes.foregroundColor==0x00aa00u,"stale palette key restores true ordinary color");
 auto foreign=painted(4,{raw(5),colorMarker(6,"foreign","palette",0x00aa00u)},0xff0000u);
 check(paragraphIn(resolve(root({colorSource({foreign}),other}))).getConcreteProps().textAttributes.foregroundColor==0x00aa00u,"foreign source owner cannot bind");
 auto unbound=painted(4,{raw(5),colorMarker(6,"","",std::nullopt)},0xff0000u);
 check(!paragraphIn(resolve(root({colorSource({unbound}),other}))).getConcreteProps().textAttributes.foregroundColor,"ordinary absent color resets a previously selected native color");
 auto nestedText=node<TextShadowNode>(7,std::make_shared<ViewProps>(),{raw(8),colorMarker(9)});
 auto outerParagraph=painted(4,{nestedText},0x0000ffu);auto nested=resolve(root({colorSource({outerParagraph}),other}));
 const auto &virtualText=static_cast<const TextShadowNode&>(*paragraphIn(nested).getChildren()[0]);
 check(virtualText.getConcreteProps().textAttributes.foregroundColor==0xff0000u,"virtual Text typed color selected");
 check(virtualText.getFamilyShared()==nestedText->getFamilyShared(),"virtual text family retained");
 check(paragraphIn(nested).getFamilyShared()==outerParagraph->getFamilyShared(),"changed virtual child clones retaining Paragraph family");
 auto removed=resolve(root({colorSource({selected.root->getChildren()[0]->getChildren()[0]},false),other}));
 check(paragraphIn(removed).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"removing the source bank restores ordinary color without a JS color delta");
 auto reparented=resolve(root({selected.root->getChildren()[0]->getChildren()[0]}));
 check(static_cast<const ParagraphShadowNode&>(*reparented.root->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"retained Text leaving last source root restores ordinary color");
 auto inner=structuralTarget(7);auto innerData=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(inner->getConcreteProps().prepared);innerData->owner="inner";inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{glyph});
 auto innerResult=resolve(root({colorSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*innerResult.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"inner source boundary without a bank blocks outer authority");
 // The exact same physical inner root can inherit outer color or author its own.
 innerData->textColorBarriers=0;
 auto inheritedInner=resolve(root({colorSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*inheritedInner.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0xff0000u,"inherited inner root preserves the exact outer color source");
 auto innerBank=std::make_shared<altroo::text_color::ColorBank>();innerBank->key="inner-palette";innerBank->parent=altroo::text_color::ColorParent{"source","palette"};innerBank->ordinary=0x0000ffu;innerBank->colors.fill(0x0000ffu);innerData->textColors=innerBank;
 auto innerGlyph=painted(4,{raw(5),colorMarker(6,"inner","inner-palette")});inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{innerGlyph});
 auto inheritedBank=resolve(root({colorSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*inheritedBank.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0xff0000u,"an inner bank's inherit case resolves the current native outer color, not captured blue");
 innerBank->parent.reset();
 auto passiveBarrier=resolve(root({colorSource({node<ViewShadowNode>(11,std::make_shared<ViewProps>(),{inner})}),other}));
 check(static_cast<const ParagraphShadowNode&>(*passiveBarrier.root->getChildren()[0]->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"an unbound passive authored scope cannot borrow a physical ancestor palette");
 innerData->textColorBarriers=511;
 auto authoredBank=resolve(root({colorSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*authoredBank.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.foregroundColor==0x0000ffu,"the same inner bank's authored case remains an outer inheritance barrier");
 auto duplicate=painted(4,{raw(5),colorMarker(6),colorMarker(7)});
 rejectWithoutClone([&]{resolve(root({colorSource({duplicate}),other}));},"duplicate bindings reject before any COW");
 auto badMarker=colorMarker(6);badMarker->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{raw(7)});
 rejectWithoutClone([&]{resolve(root({colorSource({painted(4,{raw(5),badMarker})}),other}));},"nonempty binding rejects before COW");
 auto generatedText=paragraph(4,prefix+"color",{raw(5),colorMarker(6)});
 check(classifyParagraph(*generatedText,2)==ParagraphRole::GeneratedLiteral,"empty trailing marker keeps generated literal origin");
 rejectWithoutClone([&]{classifyParagraph(*paragraph(4,prefix+"color",{colorMarker(6),raw(5)}),2);},"marker cannot split RawText fragments");
 rejectWithoutClone([&]{classifyParagraph(*paragraph(4,prefix+"color",{colorMarker(6)}),1);},"marker cannot impersonate a primitive text run");
 check(rawParses==0,"color commit selection does not invoke raw conversion");
 std::cout<<"{\"colorAssertions\":"<<assertions-before<<",\"nativeExecution\":false}\n";
 return 0;
}catch(const std::exception&e){std::cerr<<"text color finite failure: "<<e.what()<<'\n';return 1;}}
`,
  // language=TEXT
  'MetricControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Exact numeric evaluation and Text COW; mounted measurement is tested on iOS.
#include "ColorControls.cpp"
namespace metric=altroo::text_metrics;
const metric::Step inheritMetric{0,0,0,0,0,0,0,0,16,16};
const metric::Step halfFont{2,.5,2,0,0,0,0,0,16,16};
auto metricMarker(Tag tag,std::vector<metric::Step> steps={halfFont},std::string owner="source",std::string key="metrics",unsigned resets=0){
 auto presentation=std::make_shared<metric::Presentation>();presentation->binding={std::move(owner),std::move(key),std::move(steps)};presentation->ordinary={8,12,0};presentation->resets=static_cast<std::uint8_t>(resets);
 auto props=std::make_shared<altroo::text_color::MarkerProps>();props->metrics=presentation;return node<ColorMarker>(tag,props);
}
auto metricGlyph(std::vector<Node> children){auto props=std::make_shared<ViewProps>();props->textAttributes.fontSize=8;props->textAttributes.lineHeight=12;props->textAttributes.letterSpacing=0;props->nativeId="metric-glyph";return node<ParagraphShadowNode>(4,props,std::move(children));}
auto metricSource(std::vector<Node> children){
 auto source=colorSource(std::move(children),false);auto data=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(source->getConcreteProps().prepared);
 auto bank=std::make_shared<metric::Bank>();bank->key="metrics";bank->base={16,std::nullopt,std::nullopt,0};bank->ordinary={1,16,3,1.5,1,1.5,1,0,16,16};
 for(unsigned i=0;i<8;++i){bank->cases[i]=bank->ordinary;if(i&2)bank->cases[i][1]=24;}
 data->textMetrics=bank;return source;
}
const auto& metricAttributes(const Result& result){return paragraphIn(result).getConcreteProps().textAttributes;}
int preservedMetricControls(){try{
 if(preservedColorControls()!=0)return 1;
 const int before=assertions;auto other=node<ViewShadowNode>(3,std::make_shared<ViewProps>());
 auto glyph=metricGlyph({raw(5),metricMarker(6)});auto source=metricSource({glyph});auto input=root({source,other});input->sealRecursive();
 auto result=resolve(input);const auto &text=metricAttributes(result);const auto &changed=paragraphIn(result);
 check(text.fontSize==12&&text.lineHeight==18,"selected root font24 and ratio1.5 reach half-em child in same candidate");
 check(text.letterSpacing==0,"inherited absolute spacing retained");
 check(changed.getTag()==glyph->getTag()&&changed.getFamilyShared()==glyph->getFamilyShared(),"actual Paragraph tag/family retained");
 check(changed.getProps()->nativeId=="metric-glyph","nativeID retained");
 check(changed.getChildren()==glyph->getChildren(),"raw text and empty marker shared");
 check(glyph->getConcreteProps().textAttributes.fontSize==8&&glyph->getConcreteProps().textAttributes.lineHeight==12,"sealed accepted props untouched");
 check(result.decisions[0].bottom==102,"geometry and text use identical first-of-type facts");
 check(result.counts.requestedClones==3,"only changed Text/source/root cloned");
 check(resolve(result.root).root==result.root,"metric COW is idempotent");
 auto moved=resolve(root({other,result.root->getChildren()[0]}));const auto &movedText=static_cast<const ParagraphShadowNode&>(*moved.root->getChildren()[1]->getChildren()[0]).getConcreteProps().textAttributes;
 check(movedText.fontSize==8&&movedText.lineHeight==12,"retained Text reorders back to8/12");
 check(moved.root->getChildren()[1]->getChildren()[0]->getFamilyShared()==glyph->getFamilyShared(),"reorder keeps original glyph family");
 const auto valueFor=[&](std::vector<metric::Step> steps){return metricAttributes(resolve(root({metricSource({metricGlyph({raw(5),metricMarker(6,std::move(steps))})}),other})));};
 const metric::Step nativeFont{1,10,2,0,0,0,0,0,16,16};
 auto native=valueFor({nativeFont});check(native.fontSize==10&&native.lineHeight==15,"authored native font blocks only font, inherits unitless ratio");
 auto explicitStep=nativeFont;explicitStep[2]=1;explicitStep[3]=13;auto explicitText=valueFor({explicitStep});
 check(explicitText.fontSize==10&&explicitText.lineHeight==13,"native font/absolute height stay literal");
 auto relativeSpacing=halfFont;relativeSpacing[6]=2;relativeSpacing[7]=.25;
 check(valueFor({relativeSpacing}).letterSpacing==3,"descendant em spacing follows selected child font");
 auto nativeSpacing=halfFont;nativeSpacing[6]=1;nativeSpacing[7]=-2;
 check(valueFor({nativeSpacing}).letterSpacing==-2,"negative authored native spacing remains literal");
 auto sourceRatio=metricSource({metricGlyph({raw(5),metricMarker(6,{nativeFont})})});auto ratioData=std::const_pointer_cast<metric::Bank>(sourceRatio->getConcreteProps().prepared->textMetrics);
 for(auto &step:ratioData->cases){step[3]=2;step[5]=2;}
 check(metricAttributes(resolve(root({sourceRatio,other}))).lineHeight==20,"native font10 follows changing parent ratio to20");
 auto absoluteSource=metricSource({metricGlyph({raw(5),metricMarker(6)})});auto absData=std::const_pointer_cast<metric::Bank>(absoluteSource->getConcreteProps().prepared->textMetrics);
 for(auto &step:absData->cases){step[2]=1;step[3]=32;step[4]=2;}
 check(metricAttributes(resolve(root({absoluteSource,other}))).lineHeight==32,"parent native absolute height stays32 through relative font child");
 auto retained=result.root->getChildren()[0]->getChildren()[0];auto withdrawn=colorSource({retained},false);
 check(metricAttributes(resolve(root({withdrawn,other}))).fontSize==8,"withdrawn source restores ordinary with no JS delta");
 auto reparented=resolve(root({retained}));const auto &reparentedText=static_cast<const ParagraphShadowNode&>(*reparented.root->getChildren()[0]);
 check(reparentedText.getConcreteProps().textAttributes.fontSize==8,"reparented Text restores ordinary");
 check(reparentedText.getFamilyShared()==glyph->getFamilyShared(),"restoration preserves family");
 auto stale=metricGlyph({raw(5),metricMarker(6,{halfFont},"source","stale")});
 check(metricAttributes(resolve(root({metricSource({stale}),other}))).fontSize==8,"stale key cannot inherit");
 auto foreign=metricGlyph({raw(5),metricMarker(6,{halfFont},"foreign")});
 check(metricAttributes(resolve(root({metricSource({foreign}),other}))).fontSize==8,"foreign source cannot inherit");
 auto unbound=metricGlyph({raw(5),metricMarker(6,{},"","")});
 check(metricAttributes(resolve(root({metricSource({unbound}),other}))).fontSize==8,"unbound marker retains ordinary");
 auto reset=metricMarker(6,{halfFont},"source","metrics",7);auto resetProps=std::const_pointer_cast<metric::Presentation>(reset->getConcreteProps().metrics);resetProps->ordinary={std::nullopt,std::nullopt,std::nullopt};
 auto resetText=metricAttributes(resolve(root({metricSource({metricGlyph({raw(5),reset})}),other})));
 check(std::isnan(resetText.fontSize)&&std::isnan(resetText.lineHeight)&&std::isnan(resetText.letterSpacing),"explicit nulls reset each typed field");
 auto virtualProps=std::make_shared<ViewProps>();virtualProps->textAttributes.fontSize=8;virtualProps->textAttributes.lineHeight=12;virtualProps->textAttributes.letterSpacing=0;
 auto virtualText=node<TextShadowNode>(7,virtualProps,{raw(8),metricMarker(9)});auto enclosing=metricGlyph({virtualText});
 auto nested=resolve(root({metricSource({enclosing}),other}));const auto &selectedVirtual=static_cast<const TextShadowNode&>(*paragraphIn(nested).getChildren()[0]);
 check(selectedVirtual.getConcreteProps().textAttributes.fontSize==12&&selectedVirtual.getConcreteProps().textAttributes.lineHeight==18,"virtual Text typed metrics selected");
 check(selectedVirtual.getFamilyShared()==virtualText->getFamilyShared(),"virtual family retained");
 check(paragraphIn(nested).getFamilyShared()==enclosing->getFamilyShared(),"Paragraph ancestor retained when virtual child changes");
 auto inner=structuralTarget(7);auto innerData=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(inner->getConcreteProps().prepared);innerData->owner="inner";
 auto innerBank=std::make_shared<metric::Bank>();innerBank->key="inner-metrics";innerBank->base={16,24,1.5,0};innerBank->cases.fill(inheritMetric);innerBank->ordinary=inheritMetric;
 innerBank->parent=metric::Binding{"source","metrics",{nativeFont}};innerData->textMetrics=innerBank;
 inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{metricGlyph({raw(5),metricMarker(6,{inheritMetric},"inner","inner-metrics")})});
 auto composed=resolve(root({metricSource({inner}),other}));const auto &composedText=static_cast<const ParagraphShadowNode&>(*composed.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes;
 check(composedText.fontSize==10&&composedText.lineHeight==15,"nested source composes prepared passive native-font barrier");
 innerBank->parent->key="stale";auto staleParent=resolve(root({metricSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*staleParent.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.fontSize==16,"stale parent binding uses own ordinary base");
 innerBank->parent=metric::Binding{"source","metrics",{}};
 inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{glyph});
 auto nearest=resolve(root({metricSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*nearest.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.fontSize==8,"marker cannot skip nearest metric source for outer matching owner");
 auto duplicate=metricGlyph({raw(5),metricMarker(6),metricMarker(7)});
 rejectWithoutClone([&]{resolve(root({metricSource({duplicate}),other}));},"duplicate metric markers reject before COW");
 auto nonempty=metricMarker(6);nonempty->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{raw(7)});
 rejectWithoutClone([&]{resolve(root({metricSource({metricGlyph({raw(5),nonempty})}),other}));},"nonempty metric marker rejects before COW");
 auto naturalStep=inheritMetric;naturalStep[2]=6;naturalStep[4]=2;
 auto naturalState=metric::apply(metric::State{24,64,4,0},naturalStep);
 check(naturalState&&naturalState->at(1)==-1&&!naturalState->at(2),"natural operation clears parent height and unitless ratio");
 auto naturalText=valueFor({naturalStep,halfFont});
#ifdef ANDROID
 check(naturalText.lineHeight==-1,"Android natural height uses UNSET, never zero span");
#else
 check(naturalText.lineHeight==0,"iOS natural height removes paragraph min/max constraint");
#endif
 auto zeroHeight=inheritMetric;zeroHeight[2]=1;zeroHeight[3]=0;zeroHeight[4]=2;
 check(valueFor({zeroHeight}).lineHeight==0,"genuine native zero stays zero on both platforms");
 check(naturalText.fontSize==12,"natural height retains selected relative font");
 metric::Step overflow{2,std::numeric_limits<Float>::max(),2,0,0,0,0,0,16,16};
 check(!metric::apply(metric::State{24,36,1.5,0},overflow),"overflow declines without publishing invalid attributes");
 check(metric::apply(metric::State{24,36,1.5,0},halfFont)->at(0)==12,"pure production evaluator matches selected font");
 check(rawParses==0,"no raw conversion during metric selection");
 std::cout<<"{\"metricAssertions\":"<<assertions-before<<",\"nativeExecution\":false}\n";return 0;
}catch(const std::exception&e){std::cerr<<"text metric finite failure: "<<e.what()<<'\n';return 1;}}
`,
  // language=TEXT
  'FontControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Exact production typed evaluator/resolver. Actual RN conversion and paint have separate gates.
#include "MetricControls.cpp"
namespace font=altroo::text_fonts;
font::State ordinaryFont(){font::State value;value.attributes.fontFamily="System";value.attributes.fontWeight=400;value.attributes.fontStyle=0;value.attributes.fontVariant=0;value.attributes.fontVariationSettings="'wght' 400";value.attributes.alignment=TextAlignment::Left;return value;}
font::Step selectedFont(){font::Step step;step.owns=font::allFields;step.state=ordinaryFont();step.state.attributes.fontFamily="Times New Roman";step.state.attributes.fontWeight=700;step.state.attributes.fontStyle=1;step.state.attributes.fontVariant=1;step.state.attributes.fontVariationSettings="'wght' 700";step.state.cssAlignment=font::CssAlignment::End;return step;}
auto fontMarker(Tag tag=6,std::vector<font::Step> steps={},std::string owner="source",std::string key="fonts",std::uint8_t blocked=0,std::uint8_t alignmentDirections=0,std::optional<font::DirectionAlignment> direction={}){
 auto packet=std::make_shared<font::Presentation>();packet->binding={std::move(owner),std::move(key),std::move(steps)};packet->ordinary=ordinaryFont();packet->ordinary.blocked=blocked;packet->alignmentDirections=alignmentDirections;packet->directionalAlignment=std::move(direction);
 auto props=std::make_shared<altroo::text_color::MarkerProps>();props->fonts=packet;return node<ColorMarker>(tag,props);
}
auto fontGlyph(std::vector<Node> children){auto props=std::make_shared<ViewProps>();props->textAttributes=ordinaryFont().attributes;props->textAttributes.fontSize=19;props->textAttributes.lineHeight=27;props->textAttributes.letterSpacing=2;props->textAttributes.foregroundColor=0x0000ffu;props->nativeId="font-glyph";return node<ParagraphShadowNode>(4,props,std::move(children));}
auto fontSource(std::vector<Node> children){
 auto source=colorSource(std::move(children),false);auto data=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(source->getConcreteProps().prepared);
 auto bank=std::make_shared<font::Bank>();bank->key="fonts";bank->base=ordinaryFont();bank->ordinary={ordinaryFont(),font::allFields};
 for(unsigned index=0;index<8;++index)bank->cases[index]=(index&2)?selectedFont():bank->ordinary;
 data->textFonts=bank;return source;
}
int preservedFontAndEarlierControls(){try{
 if(preservedMetricControls()!=0)return 1;
 const int before=assertions;auto other=node<ViewShadowNode>(3,std::make_shared<ViewProps>());
 auto glyph=fontGlyph({raw(5),fontMarker()});auto source=fontSource({glyph});auto accepted=root({source,other});accepted->sealRecursive();
 auto selected=resolve(accepted);const auto &attributes=metricAttributes(selected);const auto &actual=paragraphIn(selected);
 check(font::equalFields(attributes,selectedFont().state.attributes,31),"all five selected typed fonts share structural facts");
 check(selected.decisions[0].bottom==102,"fonts and geometry select the same source case");
 check(attributes.alignment==TextAlignment::Right,"LTR resolves authored CSS end");
 for(const auto flags:std::array<std::uint8_t,4>{0,1,2,3}){
  const auto sample=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{},"source","fonts",0,flags)})}),other})));
  const auto expected=(flags==1||flags==2)?TextAlignment::Left:TextAlignment::Right;
  check(sample.alignment==expected,"CSS direction and actual native paragraph direction are independent");
 }
 check(actual.getTag()==glyph->getTag()&&actual.getFamilyShared()==glyph->getFamilyShared(),"actual Paragraph identity stays exact");
 check(actual.getProps()->nativeId=="font-glyph"&&actual.getChildren()==glyph->getChildren(),"nativeID/rawText/marker are retained");
 check(attributes.fontSize==19&&attributes.lineHeight==27&&attributes.letterSpacing==2&&attributes.foregroundColor==0x0000ffu,"numeric/color ownership is not overwritten by font copying");
 check(font::equalFields(glyph->getConcreteProps().textAttributes,ordinaryFont().attributes,31),"accepted sealed font props are untouched");
 check(resolve(selected.root).root==selected.root,"font selection is idempotent");
 auto moved=resolve(root({other,selected.root->getChildren()[0]}));const auto &restored=static_cast<const ParagraphShadowNode&>(*moved.root->getChildren()[1]->getChildren()[0]);
 check(font::equalFields(restored.getConcreteProps().textAttributes,ordinaryFont().attributes,font::allFields),"retained reorder restores ordinary fonts and alignment");
 check(restored.getFamilyShared()==glyph->getFamilyShared(),"reorder preserves Text family");
 auto retained=selected.root->getChildren()[0]->getChildren()[0];
 check(font::equalFields(metricAttributes(resolve(root({colorSource({retained},false),other}))),ordinaryFont().attributes,font::allFields),"source withdrawal restores ordinary alignment too");
 auto reparented=resolve(root({retained}));check(font::equalFields(static_cast<const ParagraphShadowNode&>(*reparented.root->getChildren()[0]).getConcreteProps().textAttributes,ordinaryFont().attributes,31),"leaving source ancestry restores ordinary");
 font::Step nativeAlign;nativeAlign.owns=font::alignmentField;nativeAlign.state.attributes.alignment=TextAlignment::Left;
 const auto authored=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{nativeAlign})})}),other})));
 check(authored.alignment==TextAlignment::Left&&authored.fontWeight==700,"authored native left keeps its native meaning");
 nativeAlign.state.attributes.alignment.reset();
 const auto reset=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{nativeAlign})})}),other})));
 check(!reset.alignment&&reset.fontWeight==700,"authored null resets align alone");
 const auto legacy=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{},"source","fonts",font::alignmentField)})}),other})));
 check(legacy.alignment==TextAlignment::Left&&legacy.fontWeight==700,"legacy marker stays authoritative for original fields only");
 font::Step nativeFamily;nativeFamily.owns=1;nativeFamily.state.attributes.fontFamily="System";
 auto barrier=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{nativeFamily})})}),other})));
 check(barrier.fontFamily=="System"&&barrier.fontWeight==700&&barrier.fontStyle==1,"same-valued authored family blocks only family");
 font::Step nativeNormal;nativeNormal.owns=6;nativeNormal.state.attributes.fontWeight=400;nativeNormal.state.attributes.fontStyle=0;
 auto normal=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{nativeNormal})})}),other})));
 check(normal.fontFamily=="Times New Roman"&&normal.fontWeight==400&&normal.fontStyle==0,"explicit normal weight/style remain authored resets");
 font::Step clear;clear.owns=31;
 auto cleared=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{clear})})}),other})));
 check(cleared.fontFamily.empty()&&!cleared.fontWeight&&!cleared.fontStyle&&!cleared.fontVariant&&!cleared.fontVariationSettings,"null/undefined emission restores stock unset fields");
 for(const auto &[owner,key]:std::vector<std::pair<std::string,std::string>>{{"source","stale"},{"foreign","fonts"},{"",""}}){
  const auto value=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{},owner,key)})}),other})));
  check(font::equalFields(value,ordinaryFont().attributes,31),"stale foreign or unbound marker keeps ordinary fields");
 }
 font::Step opaque;opaque.owns=24;opaque.state.blocked=24;
 auto opaqueResult=metricAttributes(resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6,{opaque})})}),other})));
 check(opaqueResult.fontFamily=="Times New Roman"&&opaqueResult.fontVariant==0&&opaqueResult.fontVariationSettings=="'wght' 400","opaque passive fields retain ordinary conversion while unrelated fonts select");
 auto opaqueMarker=fontMarker(6,{},"source","fonts",24);auto opaqueGlyph=fontGlyph({raw(5),opaqueMarker});
 auto opaqueProps=std::static_pointer_cast<ViewProps>(std::const_pointer_cast<Props>(opaqueGlyph->getProps()));opaqueProps->textAttributes.fontVariant=9;opaqueProps->textAttributes.fontVariationSettings="native processed record";
 auto untouched=metricAttributes(resolve(root({fontSource({opaqueGlyph}),other})));
 check(untouched.fontVariant==9&&untouched.fontVariationSettings=="native processed record","opaque emitted fields remain owned by actual RN props");
 check(untouched.fontFamily=="Times New Roman","opaque emitted fields do not block unrelated selected family");
 auto virtualProps=std::make_shared<ViewProps>();virtualProps->textAttributes=ordinaryFont().attributes;
 auto virtualText=node<TextShadowNode>(7,virtualProps,{raw(8),fontMarker(9)});auto enclosing=fontGlyph({virtualText});
 auto virtualResult=resolve(root({fontSource({enclosing}),other}));const auto &virtualSelected=static_cast<const TextShadowNode&>(*paragraphIn(virtualResult).getChildren()[0]);
 check(font::equalFields(virtualSelected.getConcreteProps().textAttributes,selectedFont().state.attributes,31),"virtual Text selects all typed font fields");
 check(virtualSelected.getConcreteProps().textAttributes.alignment==TextAlignment::Right,"alignment reaches the retained virtual Text");
 check(virtualSelected.getFamilyShared()==virtualText->getFamilyShared()&&paragraphIn(virtualResult).getFamilyShared()==enclosing->getFamilyShared(),"virtual selection retains paragraph and span families");
 auto inner=structuralTarget(20);auto innerData=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(inner->getConcreteProps().prepared);innerData->owner="inner";
 auto innerBank=std::make_shared<font::Bank>();innerBank->key="inner-fonts";innerBank->base=ordinaryFont();innerBank->parent=font::Binding{"source","fonts",{nativeFamily}};innerData->textFonts=innerBank;
 inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{fontGlyph({raw(5),fontMarker(6,{},"inner","inner-fonts")})});
 auto nested=resolve(root({fontSource({inner}),other}));const auto nestedAttrs=static_cast<const ParagraphShadowNode&>(*nested.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes;
 check(nestedAttrs.fontFamily=="System"&&nestedAttrs.fontWeight==700,"nested source composes a prepared passive family barrier");
 innerBank->parent->key="stale";auto staleParent=resolve(root({fontSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*staleParent.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.fontWeight==400,"stale parent key falls back to exact ordinary base");
 inner->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{glyph});
 auto nearest=resolve(root({fontSource({inner}),other}));
 check(static_cast<const ParagraphShadowNode&>(*nearest.root->getChildren()[0]->getChildren()[0]->getChildren()[0]).getConcreteProps().textAttributes.fontFamily=="System","a marker cannot skip the nearest source for a matching outer key");
 rejectWithoutClone([&]{resolve(root({fontSource({fontGlyph({raw(5),fontMarker(6),fontMarker(7)})}),other}));},"duplicate font markers reject before mutation");
 using Direction=facebook::yoga::Direction;
 auto inlineFont=[](font::CssAlignment value,std::string owner="source"){
  return fontGlyph({raw(5),fontMarker(6,{},"","",0,0,font::DirectionAlignment{std::move(owner),value})});
 };
 auto mountRtl=[](Node child){
  auto source=fontSource({std::move(child)});
  auto data=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(source->getConcreteProps().prepared);
  data->directionSource=true;
  for(unsigned index=0;index<8;++index)
   std::const_pointer_cast<ViewProps>(data->candidates.at(index))->yogaStyle.setDirection(Direction::RTL);
  return source;
 };
 {
  DirectionalLineManagers caches;
  auto props=std::make_shared<ViewProps>();
  props->onTextLayout=true;
  auto text=node<ParagraphShadowNode>(4,props,{raw(5)});
  auto tree=root({mountRtl(text)});
  tree->sealRecursive();
  auto paragraph=[](const Result &result){
   return std::dynamic_pointer_cast<const ParagraphShadowNode>(
       result.root->getChildren()[0]->getChildren()[0]);
  };
  auto selected=resolve(tree,&caches);
  auto rtl=paragraph(selected);
  check(rtl && rtl->manager && !text->manager && rtl->getFamilyShared()==text->getFamilyShared(),
        "stock binds only a fresh clone, retaining paragraph identity");
  check(paragraph(resolve(tree,&caches))->manager==rtl->manager,"reuse the runtime's RTL cache");
  DirectionalLineManagers otherCaches;
  check(paragraph(resolve(tree,&otherCaches))->manager!=rtl->manager,"do not share across runtimes");
  check(paragraph(resolve(tree))==text,"the patched renderer retains its normal manager");
  check(paragraph(resolve(root({fontSource({text})}),&caches))==text,"no inherited direction source");
  auto silent=fontGlyph({raw(5)});
  check(paragraph(resolve(root({mountRtl(silent)}),&caches))==silent,"no line listener, no clone");
  auto ltrProps=std::make_shared<ViewProps>(*props);
  ltrProps->yogaStyle.setDirection(Direction::LTR);
  auto local=node<ParagraphShadowNode>(4,ltrProps,{raw(5)});
  auto ltr=paragraph(resolve(root({mountRtl(local)}),&caches));
  check(ltr->manager && ltr->manager!=rtl->manager,"explicit LTR uses a separate line cache");
  auto mounted=std::const_pointer_cast<ParagraphShadowNode>(rtl);
  mounted->metrics.layoutDirection=LayoutDirection::RightToLeft;
  selected.root->sealRecursive();
  auto stable=resolve(selected.root,&caches);
  check(stable.root==selected.root && !stable.counts.requestedClones,
        "unchanged mounted text reuses the whole candidate without cloning");
  auto opposite=mountRtl(mounted);
  for(auto &candidate:opposite->getConcreteProps().prepared->candidates.cases)
   std::const_pointer_cast<ViewProps>(candidate)->yogaStyle.setDirection(Direction::LTR);
  check(paragraph(resolve(root({opposite}),&caches))->manager==ltr->manager,
        "a retained paragraph switches cache with its inherited direction");
 }
 auto summary=[](Node child,std::string owner="source"){
  auto props=std::make_shared<AltrooMUIInteractiveViewProps>();
  props->muiDirectionOwner=std::move(owner);
  props->yogaStyle.setDirection(Direction::LTR);
  props->rightBorder=5;
  auto result=node<InteractiveHost>(21,props,{std::move(child)});
  if(!props->muiDirectionOwner.empty()){
   auto opposite=std::make_shared<AltrooMUIInteractiveViewProps>(*props);
   opposite->yogaStyle.setDirection(Direction::RTL);
   opposite->leftBorder=4;
   opposite->rightBorder.reset();
   opposite->seal();
   result->retainDirections(props,opposite);
  }
  return result;
 };
 auto summaryDirection=[](const Node &node){
  return static_cast<const InteractiveHost&>(*node).getConcreteProps().yogaStyle.direction();
 };
 auto align=[](const Node &node){
  return static_cast<const ParagraphShadowNode&>(*node).getConcreteProps().textAttributes.alignment;
 };
 auto generatedProps=std::make_shared<AltrooMUIInteractiveViewProps>();
 generatedProps->muiDirectionOwner="source";
 generatedProps->yogaStyle.setDirection(Direction::LTR);
 auto generatedSummary=node<AltrooMUIInteractiveViewShadowNode>(21,generatedProps,{inlineFont(font::CssAlignment::Left)});
 auto generatedResult=resolve(root({mountRtl(generatedSummary)})).root->getChildren()[0]->getChildren()[0];
 check(generatedSummary->getComponentHandle()==InteractiveHost::Handle()&&generatedResult==generatedSummary,
       "the generated host has the same handle and keeps ordinary layout without prepared storage");
 auto inputSummary=summary(inlineFont(font::CssAlignment::Left));
 auto directionCandidate=root({mountRtl(inputSummary)});
 directionCandidate->sealRecursive();
 auto directionResult=resolve(directionCandidate);
 auto rtlSummary=directionResult.root->getChildren()[0]->getChildren()[0];
 check(summaryDirection(rtlSummary)==Direction::RTL&&align(rtlSummary->getChildren()[0])==TextAlignment::Right,"physical Summary and CSS left share the selected RTL commit");
 check(summaryDirection(inputSummary)==Direction::LTR&&align(inputSummary->getChildren()[0])==TextAlignment::Left,"accepted Summary and Paragraph props remain ordinary");
 const auto &rtlBorders=static_cast<const InteractiveHost&>(*rtlSummary).getConcreteProps();
 check(rtlBorders.leftBorder==4&&!rtlBorders.rightBorder,"the selected direction retains the matching whole View props");
 check(rtlSummary->getFamilyShared()==inputSummary->getFamilyShared()&&rtlSummary->getChildren()[0]->getFamilyShared()==inputSummary->getChildren()[0]->getFamilyShared(),"Summary and Paragraph keep their original Fabric families");
 check(resolve(directionResult.root).root==directionResult.root,"selected native direction is idempotent");
 auto restoredSummary=resolve(root({rtlSummary})).root->getChildren()[0];
 check(summaryDirection(restoredSummary)==Direction::LTR&&align(restoredSummary->getChildren()[0])==TextAlignment::Left,"detaching restores both ordinary directions");
 const auto &restoredBorders=static_cast<const InteractiveHost&>(*restoredSummary).getConcreteProps();
 check(!restoredBorders.leftBorder&&restoredBorders.rightBorder==5,"detaching restores the ordinary edge fields too");
 auto portal=node<PortalCanvas>(22,std::make_shared<ViewProps>(),{rtlSummary});
 auto portalResult=resolve(root({mountRtl(portal)})).root->getChildren()[0]->getChildren()[0]->getChildren()[0];
 check(summaryDirection(portalResult)==Direction::LTR&&align(portalResult->getChildren()[0])==TextAlignment::Left,"a portal blocks both owned directions");
 auto unrelated=resolve(root({mountRtl(summary(inlineFont(font::CssAlignment::Left,"foreign"),"foreign"))})).root->getChildren()[0]->getChildren()[0];
 check(summaryDirection(unrelated)==Direction::LTR&&align(unrelated->getChildren()[0])==TextAlignment::Left,"foreign owner cannot claim a physical direction");
 auto explicitLtr=resolve(root({mountRtl(summary(inlineFont(font::CssAlignment::Left),""))})).root->getChildren()[0]->getChildren()[0];
 check(summaryDirection(explicitLtr)==Direction::LTR&&align(explicitLtr->getChildren()[0])==TextAlignment::Left,"explicit native Summary LTR still wins");
 auto authoredParagraph=inlineFont(font::CssAlignment::Left);
 std::const_pointer_cast<ViewProps>(std::static_pointer_cast<const ViewProps>(authoredParagraph->getProps()))->yogaStyle.setDirection(Direction::LTR);
 auto paragraphOverride=resolve(root({mountRtl(summary(authoredParagraph))})).root->getChildren()[0]->getChildren()[0];
 check(summaryDirection(paragraphOverride)==Direction::RTL&&align(paragraphOverride->getChildren()[0])==TextAlignment::Left,"explicit native Paragraph LTR wins at the Text host");
 auto retainedBankMarker=fontMarker(6,{},"source","fonts",0,1,font::DirectionAlignment{"source",font::CssAlignment::Native});
 auto bankWithDirection=resolve(root({mountRtl(summary(fontGlyph({raw(5),retainedBankMarker}))),other})).root->getChildren()[0]->getChildren()[0];
 check(align(bankWithDirection->getChildren()[0])==TextAlignment::Right,"the selected CSS end uses the same actual paragraph direction");
 auto nativeOnly=resolve(root({mountRtl(summary(inlineFont(font::CssAlignment::Native)))})).root->getChildren()[0]->getChildren()[0];
 check(align(nativeOnly->getChildren()[0])==TextAlignment::Left,"genuine native alignment stays unchanged under a CSS owner");
 check(rawParses==0,"font evaluation performs no raw conversion");
 std::cout<<"{\"fontAssertions\":"<<assertions-before<<",\"nativeExecution\":false}\n";return 0;
}catch(const std::exception&e){std::cerr<<"text font finite failure: "<<e.what()<<'\n';return 1;}}
`,
  'DecorationControls.cpp': String.raw`// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#include "FontControls.cpp"
using DecorationMarker=altroo::text_color::ColorMarkerShadowNode;
using DecorationBinding=altroo::text_decoration::Binding;
using DecorationPaint=altroo::text_decoration::Paint;

auto decorationMarker(Tag tag, const std::shared_ptr<const DecorationBinding> &binding, int effect = 0) {
 auto props=std::make_shared<altroo::text_color::ColorMarkerProps>();
 props->decoration=binding;
 props->effectProps=effect;
 return node<DecorationMarker>(tag,props);
}

auto decorationRoot(const Node &glyph, std::string key) {
 auto source=structuralTarget(2);
 auto props=std::make_shared<Owned>(source->getConcreteProps());
 auto own=std::make_shared<altroo::owned_transport_proof::Prepared>(*props->prepared);
 own->owner="source";
 own->textDecoration=key;
 own->textShadow=std::move(key);
 props->prepared=own;
 source->props=props;
 source->children=std::make_shared<const std::vector<Node>>(std::vector<Node>{glyph});
 return source;
}

int main(){try{
 if(preservedFontAndEarlierControls()!=0)return 1;
 const auto before=assertions;
 auto binding=std::make_shared<DecorationBinding>();
 binding->owner="source";
 binding->key="decoration";
 binding->ordinary=DecorationPaint{2,0,0x0000ffu,true,0};
 binding->cases.emplace().fill(binding->ordinary);
 (*binding->cases)[2]={3,0,0x0000ffu,true,1};
 auto marker=decorationMarker(6,binding);
 auto glyph=painted(4,{raw(5),marker});
 auto other=node<ViewShadowNode>(3,std::make_shared<ViewProps>());
 auto input=root({decorationRoot(glyph,"decoration"),other});
 input->sealRecursive();
 auto selected=resolve(input);
 const auto &text=paragraphIn(selected);
 const auto &paint=text.getConcreteProps().textAttributes;
 check(selected.decisions.front().bottom==102,"decoration and geometry share a native root case");
 check(paint.textDecorationLineType==3&&paint.textDecorationStyle==0&&paint.textDecorationColor==0x0000ffu,
       "selected native Text attributes carry combined strokes");
 const auto &selectedMarker=static_cast<const DecorationMarker&>(*text.getChildren().back());
 check(selectedMarker.getConcreteProps().effectProps==1,"distinct effect selected in the same COW revision");
 check(selectedMarker.getFamilyShared()==marker->getFamilyShared()&&text.getFamilyShared()==glyph->getFamilyShared(),
       "paint keeps the native marker and Text families");
 check(resolve(selected.root).root==selected.root,"selected native decoration is idempotent");
 auto reversed=resolve(root({other,selected.root->getChildren()[0]}));
 const auto &ordinary=static_cast<const ParagraphShadowNode&>(*reversed.root->getChildren()[1]->getChildren()[0]);
 const auto &ordinaryMarker=static_cast<const DecorationMarker&>(*ordinary.getChildren().back());
 check(reversed.decisions.front().bottom==105&&ordinary.getConcreteProps().textAttributes.textDecorationLineType==2,
       "reordering restores the ordinary stroke with the new root geometry");
 check(ordinaryMarker.getConcreteProps().effectProps==0,"reordering removes the previous pair effect");
 auto stale=resolve(root({decorationRoot(selected.root->getChildren()[0]->getChildren()[0],"new-key"),other}));
 check(paragraphIn(stale).getConcreteProps().textAttributes.textDecorationLineType==2,
       "a stale decoration programme cannot paint a new root revision");
 check(static_cast<const DecorationMarker&>(*paragraphIn(stale).getChildren().back()).getConcreteProps().effectProps==0,
       "a stale marker clears its earlier selected effect");
 rejectWithoutClone([&]{resolve(root({decorationRoot(painted(4,{raw(5),marker,decorationMarker(7,binding)}),"decoration"),other}));},
                  "duplicate decoration sources reject before COW");
 auto opaque=std::make_shared<DecorationBinding>();
 opaque->ordinary=DecorationPaint{0,std::nullopt,std::nullopt,false,0};
 auto nativeColorGlyph=painted(4,{raw(5),decorationMarker(6,opaque,1)});
 auto nativeColorProps=std::make_shared<ParagraphProps>(nativeColorGlyph->getConcreteProps());
 nativeColorProps->textAttributes.textDecorationLineType=3;
 nativeColorProps->textAttributes.textDecorationColor=0xaabbccu;
 nativeColorGlyph->props=nativeColorProps;
 const auto opaqueResult=resolve(root({decorationRoot(nativeColorGlyph,"decoration"),other}));
 const auto &opaqueText=paragraphIn(opaqueResult);
 check(opaqueText.getConcreteProps().textAttributes.textDecorationLineType==0&&
       opaqueText.getConcreteProps().textAttributes.textDecorationColor==0xaabbccu,
       "an ordinary clear restores the line without overwriting a native color");
 check(static_cast<const DecorationMarker&>(*opaqueText.getChildren().back()).getConcreteProps().effectProps==0,
       "ordinary native color clears the prior independent effect");
 auto effectOnly=std::make_shared<DecorationBinding>();
 effectOnly->ordinary=DecorationPaint{2,0,0x0000ffu,true,0};
 auto staleEffect=painted(4,{raw(5),decorationMarker(6,effectOnly,1)});
 auto matchingProps=std::make_shared<ParagraphProps>(staleEffect->getConcreteProps());
 effectOnly->ordinary.apply(matchingProps->textAttributes);
 staleEffect->props=matchingProps;
 auto effectsInput=root({staleEffect});
 auto effectsOutput=resolve(effectsInput);
 const auto &effectText=static_cast<const ParagraphShadowNode&>(*effectsOutput.root->getChildren().front());
 check(effectText.getProps()==matchingProps,"effect-only update leaves matching native Text attributes shared");
 check(static_cast<const DecorationMarker&>(*effectText.getChildren().back()).getConcreteProps().effectProps==0,
       "effect-only update clears a stale marker even when no root or stock Text prop changed");
 check(resolve(effectsOutput.root).root==effectsOutput.root,"effect-only rewrite is idempotent");
 auto shadow=std::make_shared<altroo::text_shadow::Binding>();
 shadow->owner="source";
 shadow->key="shadow-key";
 shadow->ordinary={0x009933u, Size{3,4}, 0, true, true, true};
 shadow->cases.emplace().fill(shadow->ordinary);
 (*shadow->cases)[2]={0xea0022u, Size{7,5}, 1, true, true, true};
 auto shadowMarkerProps=std::make_shared<altroo::text_color::MarkerProps>();
 shadowMarkerProps->shadow=shadow;
 auto shadowMarker=node<DecorationMarker>(6,shadowMarkerProps);
 auto shadowGlyph=painted(4,{raw(5),shadowMarker});
 auto shadowInput=root({decorationRoot(shadowGlyph,"shadow-key"),other});
 shadowInput->sealRecursive();
 auto shadowSelected=resolve(shadowInput);
 const auto &shadowResult=paragraphIn(shadowSelected).getConcreteProps().textAttributes;
 check(shadowSelected.decisions.front().bottom==102&&shadowResult.textShadowColor==0xea0022u&&
       shadowResult.textShadowOffset==Size{7,5}&&shadowResult.textShadowRadius==1,
       "Root geometry and all three individual shadow attributes change together");
 check(paragraphIn(shadowSelected).getFamilyShared()==shadowGlyph->getFamilyShared(),
       "Changing shadow retains the Text family");
 check(resolve(shadowSelected.root).root==shadowSelected.root,"Shadow replay shares the selected tree");
 auto shadowReversed=resolve(root({other,shadowSelected.root->getChildren()[0]}));
 const auto &newShadow=static_cast<const ParagraphShadowNode&>(*shadowReversed.root->getChildren()[1]->getChildren()[0]);
 const auto &restoredShadow=newShadow.getConcreteProps().textAttributes;
 check(shadowReversed.decisions.front().bottom==105&&restoredShadow.textShadowColor==0x009933u&&
       restoredShadow.textShadowOffset==Size{3,4}&&restoredShadow.textShadowRadius==0,
       "Reordering restores both the ordinary shadow and the ordinary geometry");
 auto staleShadow=resolve(root({decorationRoot(shadowSelected.root->getChildren()[0]->getChildren()[0],"other-shadow"),other}));
 check(paragraphIn(staleShadow).getConcreteProps().textAttributes.textShadowColor==0x009933u,
       "A mismatched shadow key restores ordinary paint");
 rejectWithoutClone([&]{resolve(root({decorationRoot(painted(4,{raw(5),shadowMarker,node<DecorationMarker>(7,shadowMarkerProps)}),"shadow-key"),other}));},
                    "Duplicate shadow packets are rejected before COW");
 // A virtual Text can borrow the selected Paragraph foreground through
 // TextEffect, while an attached Paragraph uses its own fallback.
 auto current=std::make_shared<altroo::text_shadow::Binding>(*shadow);
 current->ordinary={0x333333u, Size{3,4}, 0, true, true, true, true};
 current->cases.emplace().fill(current->ordinary);
 (*current->cases)[2]={0x333333u, Size{7,5}, 1, true, true, true, true};
 const auto currentMarker=[&](Tag tag, bool followsSource) {
  auto props=std::make_shared<altroo::text_color::ColorMarkerProps>();
  props->shadow=current;
  if(followsSource)props->prepared=colorMarker(tag)->getConcreteProps().prepared;
#ifdef ANDROID
  auto stock=std::make_shared<TextEffectProps>();
  stock->marker=props;
  stock->effectProps.paint=props->effectProps;
  return node<TextEffectShadowNode>(tag,stock);
#else
  return node<DecorationMarker>(tag,props);
#endif
 };
 auto inheritedText=node<TextShadowNode>(7,std::make_shared<TextProps>(),{raw(8),currentMarker(9,false)});
 auto effectTextRun=node<TextEffectShadowNode>(10,std::make_shared<ViewProps>(),{inheritedText});
 auto localProps=std::make_shared<TextProps>();
 localProps->textAttributes.foregroundColor=0x008000u;
 auto localColorText=node<TextShadowNode>(12,localProps,{raw(13),currentMarker(14,false)});
 auto detachedText=painted(15,{raw(16),currentMarker(17,false)},std::nullopt);
 auto attachment=node<ViewShadowNode>(18,std::make_shared<ViewProps>(),{detachedText});
 auto currentGlyph=painted(4,{raw(5),effectTextRun,localColorText,attachment,currentMarker(6,true)});
 auto currentSource=colorSource({currentGlyph});
 auto currentData=std::const_pointer_cast<altroo::owned_transport_proof::Prepared>(
     currentSource->getConcreteProps().prepared);
 currentData->textShadow="shadow-key";
 auto currentInput=root({currentSource,other});
 currentInput->sealRecursive();
 const auto atomic=resolve(currentInput);
 const auto &atomicText=paragraphIn(atomic);
 const auto &atomicAttrs=atomicText.getConcreteProps().textAttributes;
 check(atomic.decisions.front().bottom==102&&atomicAttrs.foregroundColor==0xff0000u&&
       atomicAttrs.textShadowColor==0xff0000u&&atomicAttrs.textShadowOffset==Size{7,5},
       "A currentColor shadow reads the candidate foreground, never the stale ordinary props");
 const auto &children=atomicText.getChildren();
 const auto &inheritedRun=static_cast<const TextShadowNode&>(*children[1]->getChildren()[0]);
 check(!inheritedRun.getConcreteProps().textAttributes.foregroundColor&&
       inheritedRun.getConcreteProps().textAttributes.textShadowColor==0xff0000u,
       "Virtual Text inherits effective Paragraph foreground through the effect");
 check(static_cast<const TextShadowNode&>(*children[2]).getConcreteProps().textAttributes.textShadowColor==0x008000u,
       "An authored virtual Text foreground wins");
 check(static_cast<const ParagraphShadowNode&>(*children[3]->getChildren()[0]).getConcreteProps().textAttributes.textShadowColor==0x333333u,
       "A new paragraph behind a View attachment starts with its own fallback");
 check(resolve(atomic.root).root==atomic.root,"CurrentColor replay is idempotent");
 auto ordinaryCurrent=resolve(root({other,atomic.root->getChildren()[0]}));
 const auto &ordinaryCurrentText=static_cast<const ParagraphShadowNode&>(*ordinaryCurrent.root->getChildren()[1]->getChildren()[0]);
 const auto &ordinaryAttrs=ordinaryCurrentText.getConcreteProps().textAttributes;
 check(ordinaryAttrs.foregroundColor==0x0000ffu&&ordinaryAttrs.textShadowColor==0x0000ffu&&
       ordinaryAttrs.textShadowOffset==Size{3,4},"Reordering restores foreground and shadow together");
 check(rawParses==0,"decoration commit selection does not invoke raw conversion");
 std::cout<<"{\"decorationAssertions\":"<<assertions-before<<",\"nativeExecution\":false}\n";
 return 0;
}catch(const std::exception &e){std::cerr<<"text decoration finite failure: "<<e.what()<<'\n';return 1;}}
`,
};
for (const [profile, defines] of [
  ['android', ['-DANDROID']],
  ['ios-float-model', ['-DMODEL_DOUBLE_FLOAT']],
]) {
  test(
    'generated paragraph exact resolver finite controls: ' + profile,
    { timeout: 60000 },
    async () => {
      const temp = await mkdtemp(path.join(os.tmpdir(), 'mui-generated-paragraph-'));
      try {
        // Quoted includes search the including header's directory first. Isolate
        // the exact two production headers so only framework dependencies use
        // the finite doubles, even when the real native build tree is present.
        const isolatedProduction = path.join(temp, 'production');
        await mkdir(isolatedProduction);
        for (const header of [
          'PrelayoutResolver.h',
          'AltrooInteractiveViewShadowNode.h',
          'NativeMetricData.h',
          'NativeFontData.h',
          'NativeTextShadowPaint.h',
          'GeneratedParagraphOrigin.h',
          'StructuralComponentName.h',
        ]) {
          const original = path.join(production, header);
          const isolated = path.join(isolatedProduction, header);
          await copyFile(original, isolated);
          assert.deepEqual(await readFile(isolated), await readFile(original));
        }
        for (const [name, source] of Object.entries(sources)) {
          const target = path.join(temp, name);
          await mkdir(path.dirname(target), { recursive: true });
          await writeFile(target, source);
        }
        const output = path.join(temp, 'controls');
        const compile = spawnSync(
          process.env.CXX ?? 'c++',
          [
            '-std=c++20',
            '-Wall',
            '-Wextra',
            '-Werror',
            '-O1',
            ...defines,
            '-I' + isolatedProduction,
            '-I' + path.join(temp, 'adapter'),
            path.join(temp, 'DecorationControls.cpp'),
            '-o',
            output,
          ],
          { encoding: 'utf8', timeout: 45000, maxBuffer: 1024 * 1024 },
        );
        assert.equal(compile.status, 0, compile.error?.message ?? compile.stdout + compile.stderr);
        const run = spawnSync(output, [], {
          encoding: 'utf8',
          timeout: 10000,
          maxBuffer: 1024 * 1024,
        });
        assert.equal(run.status, 0, run.error?.message ?? run.stdout + run.stderr);
        const rows = run.stdout
          .trim()
          .split('\n')
          .map((row) => JSON.parse(row));
        assert.equal(rows.length, 7);
        assert.equal(rows[1].generatedAssertions, 105);
        assert.equal(rows[1].nativeExecution, false);
        assert.equal(rows[2].siblingAssertions, 780);
        assert.equal(rows[2].nativeExecution, false);
        assert.ok(rows[3].colorAssertions >= 30);
        assert.equal(rows[3].nativeExecution, false);
        assert.ok(rows[4].metricAssertions >= 35);
        assert.equal(rows[4].nativeExecution, false);
        assert.ok(rows[5].fontAssertions >= 25);
        assert.equal(rows[5].nativeExecution, false);
        assert.ok(rows[6].decorationAssertions >= 10);
        assert.equal(rows[6].nativeExecution, false);
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    },
  );
}
