import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import type { Todo } from '../../core';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';

/**
 * The Todos Widget: one flat list. Type and press Enter to add a Todo; check
 * it off, click its text to edit it, drag it (or Alt+↑/↓) to reorder it.
 * Completed Todos collapse into their own section and are cleared 3 days
 * after completion.
 */
@Component({
  selector: 'webos-todos-widget',
  imports: [CdkDropList, CdkDrag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'material' },
  template: `
    <h2 class="title-bar">{{ webos.widgetName('todos') }}</h2>
    <form class="quick-add" (submit)="add(newTodo, $event)">
      <input #newTodo class="text-field" [placeholder]="t().add" [attr.aria-label]="t().new" autocomplete="off" maxlength="200" />
    </form>

    <ul class="open" cdkDropList cdkDropListLockAxis="y" [attr.aria-label]="t().open" (cdkDropListDropped)="drop($event)">
      @for (todo of open(); track todo.id; let index = $index) {
        <li
          class="todo"
          cdkDrag
          cdkDragPreviewClass="material"
          [cdkDragData]="todo"
        >
          <input type="checkbox" class="checkbox" [attr.aria-label]="t().complete(todo.text)" (change)="complete(todo)" />
          @if (editingId() === todo.id) {
            <input
              #editField
              class="text-field edit"
              [attr.aria-label]="t().edit"
              maxlength="200"
              [value]="todo.text"
              (keydown.enter)="finishEdit(todo, $event)"
              (keydown.escape)="cancelEdit($event)"
              (blur)="finishEdit(todo, $event)"
            />
          } @else {
            <span
              #todoText
              class="text"
              role="button"
              tabindex="0"
              [attr.aria-label]="t().editMove(todo.text)"
              (click)="startEdit(todo)"
              (keydown.enter)="startEdit(todo)"
              (keydown)="reorderWithKeys(todo, index, $event)"
              >{{ todo.text }}</span
            >
          }
          <button type="button" class="button icon-only danger delete" [attr.aria-label]="t().delete + ' ' + todo.text" [title]="t().delete" (click)="remove(todo)">
            ✕
          </button>
        </li>
      }
    </ul>

    @if (!open().length && !completed().length) {
      <p class="hint empty">{{ t().empty }}</p>
    }

    @if (completed().length) {
      <button type="button" class="completed-toggle" [attr.aria-expanded]="showCompleted()" (click)="showCompleted.set(!showCompleted())">
        <span class="chevron" [class.expanded]="showCompleted()" aria-hidden="true">›</span>
        {{ t().completed }} ({{ completed().length }})
      </button>
      @if (showCompleted()) {
        <ul class="completed" [attr.aria-label]="t().completedList">
          @for (todo of completed(); track todo.id) {
            <li class="todo done">
              <input type="checkbox" class="checkbox" checked [attr.aria-label]="t().uncheck(todo.text)" (change)="uncomplete(todo)" />
              <span class="text">{{ todo.text }}</span>
              <button type="button" class="button icon-only danger delete" [attr.aria-label]="t().delete + ' ' + todo.text" [title]="t().delete" (click)="remove(todo)">
                ✕
              </button>
            </li>
          }
        </ul>
      }
    }
  `,
  styleUrl: './todos-widget.css',
})
export class TodosWidget {
  protected readonly webos = inject(WebOSCore);
  protected readonly openTodos = this.webos.read((core) => core.todos.open());
  protected readonly completedTodos = this.webos.read((core) => core.todos.completed());
  protected readonly t = localized({
    en: {
      add: 'Add a Todo',
      new: 'New Todo',
      open: 'Open Todos',
      complete: (todo: string) => `Complete ${todo}`,
      edit: 'Edit Todo',
      editMove: (todo: string) => `Edit ${todo}. Alt+Up or Alt+Down to move it.`,
      delete: 'Delete',
      empty: 'Nothing to do. Type a Todo above and press Enter.',
      completed: 'Completed',
      completedList: 'Completed Todos',
      uncheck: (todo: string) => `Uncheck ${todo}`,
    },
    de: {
      add: 'To-do hinzufügen',
      new: 'Neues To-do',
      open: 'Offene To-dos',
      complete: (todo) => `${todo} erledigen`,
      edit: 'To-do bearbeiten',
      editMove: (todo) => `${todo} bearbeiten. Alt+Pfeil nach oben oder unten verschiebt es.`,
      delete: 'Löschen',
      empty: 'Nichts zu tun. Tippe oben ein To-do ein und drücke Enter.',
      completed: 'Erledigt',
      completedList: 'Erledigte To-dos',
      uncheck: (todo) => `${todo} wieder öffnen`,
    },
  });
  private readonly injector = inject(Injector);
  private readonly editField = viewChild<ElementRef<HTMLInputElement>>('editField');
  private readonly todoTexts = viewChildren<ElementRef<HTMLElement>>('todoText');

  protected readonly open = computed(() => this.openTodos() ?? []);
  protected readonly completed = computed(() => this.completedTodos() ?? []);
  /** The id of the Todo whose text is being edited, if any. */
  protected readonly editingId = signal<string | undefined>(undefined);
  protected readonly showCompleted = signal(false);
  protected add(field: HTMLInputElement, event: Event): void {
    event.preventDefault();
    const text = field.value;
    field.value = '';
    this.webos.send((core) => core.todos.add(text));
  }

  protected complete(todo: Todo): void {
    this.webos.send((core) => core.todos.complete(todo.id));
  }

  protected uncomplete(todo: Todo): void {
    this.webos.send((core) => core.todos.uncomplete(todo.id));
  }

  protected remove(todo: Todo): void {
    this.webos.send((core) => core.todos.delete(todo.id));
  }

  protected startEdit(todo: Todo): void {
    this.editingId.set(todo.id);
    afterNextRender(
      () => {
        const field = this.editField()?.nativeElement;
        field?.focus();
        field?.select();
      },
      { injector: this.injector },
    );
  }

  /** Saves the edit on Enter or when the field loses focus. Blank text keeps the old text. */
  protected finishEdit(todo: Todo, event: Event): void {
    if (this.editingId() !== todo.id) return;
    const text = (event.target as HTMLInputElement).value;
    this.editingId.set(undefined);
    this.webos.send((core) => core.todos.editText(todo.id, text));
  }

  protected cancelEdit(event: Event): void {
    event.stopPropagation();
    this.editingId.set(undefined);
  }

  protected drop(event: CdkDragDrop<unknown, unknown, Todo>): void {
    const todo = event.item.data;
    this.webos.send((core) => core.todos.move(todo.id, event.currentIndex));
  }

  /** Alt+↑ / Alt+↓ on a Todo's text move it, so reordering doesn't need a mouse. */
  protected reorderWithKeys(todo: Todo, index: number, event: KeyboardEvent): void {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    const toIndex = event.key === 'ArrowUp' ? index - 1 : index + 1;
    // Already at the top: nothing to move, so nothing to save.
    if (toIndex < 0) return;
    this.webos.send((core) => core.todos.move(todo.id, toIndex));
    // Keep focus on the moved Todo's text once it has re-rendered in its new place.
    afterNextRender(
      () => {
        const texts = this.todoTexts();
        texts[Math.min(toIndex, texts.length - 1)]?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
}
